FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY services/ml_engine_service/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

COPY MiniProj_611 /app/MiniProj_611
COPY shared /app/shared
COPY services/ml_engine_service/app /app/app

ENV PYTHONPATH=/app:/app/shared \
    MODEL_PATH=/app/MiniProj_611/models/fake_profile_detector.pkl

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

