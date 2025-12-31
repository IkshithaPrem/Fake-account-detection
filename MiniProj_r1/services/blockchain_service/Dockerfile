FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY services/blockchain_service/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

COPY blockchain /app/blockchain
COPY services/blockchain_service/app /app/app

ENV PYTHONPATH=/app \
    BLOCKCHAIN_DB_URL=sqlite:///data/blockchain.db

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

