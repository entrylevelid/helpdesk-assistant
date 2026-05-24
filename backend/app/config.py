from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    gemini_api_key: str = ""
    admin_username: str = "admin"
    admin_password: str = "admin"
    jwt_secret_key: str = "changeme"
    jwt_algorithm: str = "HS256"
    jwt_expire_hours: int = 8
    gemini_model: str = "gemini-2.5-flash-lite"
    chroma_persist_path: str = "./chroma_db"
    knowledge_base_path: str = "./knowledge_base"
    chat_db_path: str = "./chat_history.db"

    class Config:
        env_file = ".env"


settings = Settings()
