"""
Database initialization script
"""

import logging
from sqlalchemy.orm import Session
from app.db.session import engine, SessionLocal
from app.db.models import Base, User, Patient, MedicalFile

logger = logging.getLogger(__name__)


def init_db() -> None:
    """
    Initialize database tables
    Creates all tables defined in models
    """
    try:
        logger.info("Creating database tables...")
        Base.metadata.create_all(bind=engine)
        logger.info("✅ Database tables created successfully")
    except Exception as e:
        logger.error(f"❌ Failed to create database tables: {str(e)}")
        raise


def check_db_connection() -> bool:
    """
    Check if database connection is working
    
    Returns:
        bool: True if connection is successful
    """
    try:
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        logger.info("✅ Database connection successful")
        return True
    except Exception as e:
        logger.error(f"❌ Database connection failed: {str(e)}")
        return False


def drop_all_tables() -> None:
    """
    Drop all database tables
    WARNING: This will delete all data!
    """
    try:
        logger.warning("Dropping all database tables...")
        Base.metadata.drop_all(bind=engine)
        logger.info("✅ All tables dropped successfully")
    except Exception as e:
        logger.error(f"❌ Failed to drop tables: {str(e)}")
        raise


def reset_database() -> None:
    """
    Reset database - Drop and recreate all tables
    WARNING: This will delete all data!
    """
    logger.warning("⚠️  Resetting database - All data will be lost!")
    drop_all_tables()
    init_db()
    logger.info("✅ Database reset complete")


if __name__ == "__main__":
    # Setup logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # Initialize database
    init_db()
