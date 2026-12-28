from django.db import connection
from django.http import JsonResponse


def health(request):
    try:
        connection.ensure_connection()
        database = 'ok'
        status = 200
    except Exception:
        database = 'error'
        status = 503
    return JsonResponse({'status': 'ok' if status == 200 else 'error', 'database': database}, status=status)
