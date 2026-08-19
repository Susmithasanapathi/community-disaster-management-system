import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import DATABASE_URL, IS_SQLITE

# Setup engine arguments
engine_args = {}
if IS_SQLITE:
    engine_args["connect_args"] = {"check_same_thread": False}
else:
    # PostgreSQL production pooling settings
    engine_args["pool_size"] = 10
    engine_args["max_overflow"] = 20
    engine_args["pool_recycle"] = 3600
    engine_args["pool_pre_ping"] = True

engine = create_engine(DATABASE_URL, **engine_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency to get db session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """
    Initializes the database using init.sql and seeds it with seed.sql
    if it is an SQLite database that was newly created, or if forced.
    For PostgreSQL, this can be run manually or schema created on startup.
    """
    db_file_new = False
    if IS_SQLITE:
        db_path = DATABASE_URL.replace("sqlite:///", "")
        if not os.path.exists(db_path) or os.path.getsize(db_path) == 0:
            db_file_new = True
            
    # Always run base metadata creation first
    Base.metadata.create_all(bind=engine)
    
    # If SQLite file is new, or in general, let's check if the users table is empty to apply seed
    db = SessionLocal()
    try:
        # Check if we should initialize schema from SQL files
        # (Useful if Tables weren't created by declarative metadata or for seeding)
        user_count = 0
        try:
            user_count = db.execute(text("SELECT COUNT(*) FROM users")).scalar()
        except Exception:
            # Table doesn't exist, need to run init.sql
            db_file_new = True
            db.rollback()
            
        if db_file_new:
            print("Initializing database from schema...")
            # Find init.sql and seed.sql relative to root
            root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
            init_sql_path = os.path.join(root_dir, "database", "init.sql")
            seed_sql_path = os.path.join(root_dir, "database", "seed.sql")
            
            if os.path.exists(init_sql_path):
                with open(init_sql_path, "r", encoding="utf-8") as f:
                    statements = f.read().split(";")
                    for stmt in statements:
                        if stmt.strip():
                            db.execute(text(stmt))
                db.commit()
                print("Database schema initialized successfully.")
            
            if os.path.exists(seed_sql_path):
                print("Seeding database...")
                with open(seed_sql_path, "r", encoding="utf-8") as f:
                    statements = f.read().split(";")
                    for stmt in statements:
                        if stmt.strip():
                            db.execute(text(stmt))
                db.commit()
                print("Database seeded successfully.")
        else:
            print(f"Database already initialized (users count: {user_count}). Skipping initialization.")
            
    except Exception as e:
        print(f"Error initializing/seeding database: {e}")
        db.rollback()
    finally:
        db.close()
