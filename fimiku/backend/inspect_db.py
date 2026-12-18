
import sqlite3
import shutil
import os

database = "db.sqlite3"
backup = "db.sqlite3.before_repair"

if not os.path.exists(database):
    print("ERROR: db.sqlite3 does not exist.")
    raise SystemExit(1)

if not os.path.exists(backup):
    shutil.copy2(database, backup)

connection = sqlite3.connect(database)

print("\nDATABASE TABLES:")
tables = connection.execute(
    "SELECT name FROM sqlite_master WHERE type='table'"
).fetchall()

for table in tables:
    print(table[0])

print("\nMIGRATION TABLE STRUCTURE:")

try:
    columns = connection.execute(
        "PRAGMA table_info(django_migrations)"
    ).fetchall()

    for column in columns:
        print(column)
except sqlite3.Error as error:
    print("Database error:", error)

connection.close()

print("\nBackup created:", os.path.exists(backup))
