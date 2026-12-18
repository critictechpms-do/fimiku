import sqlite3

conn = sqlite3.connect("db.sqlite3")

print("DATABASE TABLES:")
tables = conn.execute(
    "SELECT name FROM sqlite_master WHERE type='table'"
).fetchall()
print(tables)

print("\nMIGRATION TABLE STRUCTURE:")
columns = conn.execute(
    "PRAGMA table_info(django_migrations)"
).fetchall()
print(columns)

conn.close()