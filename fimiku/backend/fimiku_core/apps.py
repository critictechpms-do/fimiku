
from django.conf import settings
from django.contrib.admin.apps import AdminConfig
from django.contrib.auth.apps import AuthConfig
from django.contrib.contenttypes.apps import ContentTypesConfig


if getattr(settings, "DB_ENGINE", "sqlite") == "mongodb":
    DEFAULT_AUTO_FIELD = (
        "django_mongodb_backend.fields.ObjectIdAutoField"
    )
else:
    DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


class MongoAdminConfig(AdminConfig):
    default_auto_field = DEFAULT_AUTO_FIELD


class MongoAuthConfig(AuthConfig):
    default_auto_field = DEFAULT_AUTO_FIELD


class MongoContentTypesConfig(ContentTypesConfig):
    default_auto_field = DEFAULT_AUTO_FIELD
