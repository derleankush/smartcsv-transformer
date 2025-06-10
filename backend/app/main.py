from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from mysql.connector.cursor_cext import CMySQLCursor # For type hinting
from pydantic import BaseModel
import io
import os
from langchain_openai import ChatOpenAI
import pandas as pd
from . import crud, schemas, db_utils, dependencies
from dotenv import load_dotenv
from langchain_experimental.agents.agent_toolkits import create_pandas_dataframe_agent
from langchain.agents.agent_types import AgentType
from typing import Dict, Any, Optional

load_dotenv()

app = FastAPI(title="SmartCSV Transformer Backend")

# CORS Configuration
origins = [
    "http://localhost",
    "http://localhost:8000",
    "http://localhost:5173",
    # Add your frontend origin
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AIQueryRequest(BaseModel):
    query: str
    csvString: str
    headers: list[str] # Though pandas will infer headers from csvString



# This is the function you need to add to your code.
def parse_agent_response_to_df(response: Dict[str, Any]) -> Optional[pd.DataFrame]:
    """
    Parses the string output from a LangChain agent's response to a pandas DataFrame.

    The agent's output is expected to contain a Markdown formatted table.
    This function will find the table, parse it, and clean it up.

    Args:
        response (Dict[str, Any]): The dictionary response from agent_executor.invoke().

    Returns:
        Optional[pd.DataFrame]: A pandas DataFrame if a table is found and parsed
                                successfully, otherwise None.
    
    Raises:
        ValueError: If the 'output' key is not in the response or doesn't
                    contain a recognizable table.
    """
    # 1. Get the output string
    output_text = response.get('output')
    if not isinstance(output_text, str):
        raise ValueError("The 'output' key in the response is not a string.")

    # 2. Find and isolate the Markdown table lines
    lines = output_text.strip().split('\n')
    
    # Filter for lines that are part of a markdown table (start and end with '|')
    table_lines = [line.strip() for line in lines if line.strip().startswith('|') and line.strip().endswith('|')]
    
    if len(table_lines) < 2: # Need at least a header and one row of data
        raise ValueError("Could not find a valid Markdown table in the agent's output.")

    # 3. Reconstruct the table string and read it with pandas
    # The second line is the separator (e.g., |---:|:---|), which we can use
    # to determine the header. We'll give the cleaned lines to read_csv.
    # We join by newline to make it a single string block.
    table_string = "\n".join(table_lines)

    # Use StringIO to treat the string as a file
    try:
        # We use '|' as a separator and skip initial whitespace
        df = pd.read_csv(io.StringIO(table_string), sep='|', index_col=1, skipinitialspace=True)
    except Exception as e:
        raise ValueError(f"Pandas failed to parse the table string. Error: {e}")

    # 4. Clean up the DataFrame
    # - The first and last columns will be empty because of the leading/trailing '|'
    # - Column headers and data might have extra spaces
    
    # Drop columns that are completely empty (the ones from the outer pipes)
    df = df.dropna(axis='columns', how='all')

    # Strip whitespace from column headers
    df.columns = df.columns.str.strip()
    
    # Strip whitespace from all string/object columns
    for col in df.select_dtypes(['object']):
        df[col] = df[col].str.strip()
        
    # The first column used for markdown alignment is often read as an unnamed index
    if df.columns[0].strip().lower().startswith('unnamed'):
        df = df.iloc[:, 1:]
        
    df.reset_index(drop=True, inplace=True)

    return df

@app.on_event("startup")
async def startup_event():
    print("Application startup: Initializing database...")
    if not db_utils.initialize_database():
        print("CRITICAL: Database initialization failed. The application might not work correctly.")
    else:
        print("Database initialization successful or already initialized.")

@app.get("/")
async def read_root():
    return {"message": "Welcome to SmartCSV Transformer Backend (using mysql.connector)"}

@app.post("/signup", response_model=schemas.UserPublic, status_code=status.HTTP_201_CREATED)
async def signup_user(user_in: schemas.UserCreate, cursor: CMySQLCursor = Depends(dependencies.get_db_cursor_context)):
    db_user_dict = crud.get_user_by_email(cursor, email=user_in.email)
    if db_user_dict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    created_user_dict = crud.create_user(cursor=cursor, user=user_in)
    # Manually construct UserPublic from the dict
    return schemas.UserPublic(id=created_user_dict["id"], name=created_user_dict["name"], email=created_user_dict["email"])


@app.post("/login", response_model=schemas.Token)
async def login_for_access_token(form_data: schemas.UserLogin, cursor: CMySQLCursor = Depends(dependencies.get_db_cursor_context)):
    user_dict = crud.get_user_by_email(cursor, email=form_data.email)
    if not user_dict or not crud.verify_password(form_data.password, user_dict["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    dummy_token = f"fake-jwt-token-for-{user_dict['email']}"
    
    user_public_data = schemas.UserPublic(
        id=user_dict["id"],
        name=user_dict["name"],
        email=user_dict["email"]
    )

    return schemas.Token(
        access_token=dummy_token,
        token_type="bearer",
        user=user_public_data
    )


@app.post("/api/pandas-agent-transform")
async def pandas_agent_transform(request: AIQueryRequest):
    """
    Transforms a pandas DataFrame using the LangChain Pandas Agent.

    This function takes a DataFrame and a natural language query, creates an
    agent that can execute Python code on the DataFrame, and asks it to
    perform the transformation.

    Args:
        df (pd.DataFrame): The input pandas DataFrame to be transformed.
        query (str): The natural language instruction describing the
                     transformation. It's crucial to ask the agent to
                     "return the final dataframe" in the query.

    Returns:
        Dict[str, Any]: The response dictionary from the agent. The final answer
                        or transformed DataFrame representation is typically in
                        the 'output' key.
    """
    try:
        # 1. Load CSV string into Pandas DataFrame
        csv_file_like_object = io.StringIO(request.csvString)
        df = pd.read_csv(csv_file_like_object)
        query = request.query.lower()

        # --- 1. Sanity Checks ---
        if not isinstance(df, pd.DataFrame):
            raise TypeError("Input 'df' must be a pandas DataFrame.")
        if not isinstance(query, str) or not query:
            raise ValueError("Input 'query' must be a non-empty string.")
        if not os.getenv("OPENAI_API_KEY"):
            raise EnvironmentError(
                "OPENAI_API_KEY environment variable not set. "
                "Please set it before running the function."
            )

        # --- 2. Initialize the LLM ---
        # We use a temperature of 0 to get more deterministic and predictable results.
        # GPT-4 is generally better at complex reasoning and code generation.
        llm = ChatOpenAI(model="gpt-4o",temperature=0)

        # --- 3. Create the Pandas DataFrame Agent ---
        # The agent is an "AgentExecutor" which chains the LLM with the tool (python_repl).
        # verbose=True allows us to see the agent's thought process.
        # handle_parsing_errors=True makes the agent more robust.
        agent_executor = create_pandas_dataframe_agent(
            llm=llm,
            df=df,
            agent_type=AgentType.OPENAI_FUNCTIONS,
            verbose=True,
            handle_parsing_errors=True,
            allow_dangerous_code=True
        )

        print(f"\n> Executing query: '{query}'")

        # --- 4. Invoke the Agent ---
        # The agent will interpret the query, write python code to execute on the
        # dataframe, and return the result.
        response = agent_executor.invoke({"input": query})

        print("\n\n\n\n Response type -->>>",type(response))

        print("\n\n\n\n Response -->>>",response)
        print("\n\n")


        transformed_df = parse_agent_response_to_df(response)

        # 2. --- Your Pandas Agent Logic ---
        # This is the core part you need to implement.
        # It will take `df` and `request.query` and use an AI model
        # to perform transformations on the DataFrame.
        #
        # Example (conceptual, using a hypothetical direct Gemini call or LangChain agent):
        #
        # If using LangChain Pandas Agent:
        # agent = create_pandas_dataframe_agent(llm, df, verbose=True, allow_dangerous_code=True) # Be CAREFUL with allow_dangerous_code
        # response = agent.invoke(request.query)
        # # The transformed DataFrame might be accessible through the agent's state or a specific method,
        # # or the agent might modify `df` in-place (less common for newer LangChain agents).
        # # For this example, let's assume the agent returns the python code to execute
        # # and you execute it in a sandboxed environment.
        # # This part is highly dependent on your Pandas Agent implementation.
        # # For a simple simulation, let's modify the df based on the query:
        
        # transformed_df = df.copy() # Start with a copy

        # # --- Mock transformation based on query ---
        # # Replace this with your actual Pandas Agent call and execution
        # if "add mock column" in request.query.lower():
        #     transformed_df["Mock_AI_Column_Backend"] = "Backend_AI_Value"
        # elif "remove first row" in request.query.lower() and not transformed_df.empty:
        #     transformed_df = transformed_df.iloc[1:]
        # elif "error" in request.query.lower(): # Simulate an agent error
        #      raise ValueError("AI Agent simulated error based on query.")
        # # --- End Mock ---

        # 3. Convert transformed DataFrame back to CSV string
        transformed_csv_string = transformed_df.to_csv(index=False)
        transformed_headers = transformed_df.columns.tolist()

        return {
            "transformedCsvString": transformed_csv_string,
            "transformedHeaders": transformed_headers,
        }

    except pd.errors.EmptyDataError:
        raise HTTPException(status_code=400, detail="Provided CSV string is empty or invalid.")
    except Exception as e:
        # Log the full error for backend debugging
        print(f"Error in Pandas Agent: {e}") 
        # Return a generic or specific error to the frontend
        raise HTTPException(status_code=500, detail=str(e) or "Error processing data with AI agent.")



# Optional: To run the app with `python -m app.main` for simpler testing,
if __name__ == "__main__":
    import uvicorn
    # from dotenv import load_dotenv
    # When running with `python -m app.main`, the CWD is `smartcsv_backend`,
    # so .env is in the parent directory.
    load_dotenv(dotenv_path="../.env")
    
    from . import db_config
    if not db_config.DB_HOST:
         print("CRITICAL: DB_HOST not found. Ensure .env is loaded or vars are set.")
    else:
        print(f"DB_HOST configured: {db_config.DB_HOST}")

    print("Attempting to run Uvicorn...")
    # The app object is in `app.main`, so we point uvicorn to it.
    # The command to run this is `python -m app.main` from the `smartcsv_backend` directory.
    uvicorn.run("app.main:app", host="0.0.0.0", port=3000, reload=True)
