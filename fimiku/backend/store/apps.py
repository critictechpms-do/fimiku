
from django.apps import AppConfig
from django.conf import settings


class StoreConfig(AppConfig):
    if getattr(settings, "DB_ENGINE", "sqlite") == "mongodb":
        default_auto_field = "django_mongodb_backend.fields.ObjectIdAutoField"
    else:
        default_auto_field = "django.db.models.BigAutoField"

    name = "store"
    verbose_name = "Fimiku Baby Store"
