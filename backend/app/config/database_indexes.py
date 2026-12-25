
def create_database_indexes(database):
    """
    Create indexes required by the application.
    """

    database.users.create_index(
        [("email", 1)],
        unique=True,
        name="unique_user_email"
    )

    print("Database indexes created successfully!")
