
import os
import json
import boto3
from datetime import datetime, timezone


def get_s3_client():
    return boto3.client(
        "s3",
        region_name=os.getenv("AWS_REGION", "ap-south-1"),
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY")
    )


def upload_backup(data):
    bucket = os.getenv("AWS_S3_BUCKET")

    if not bucket:
        raise ValueError("AWS_S3_BUCKET is not configured")

    timestamp = datetime.now(timezone.utc).isoformat()

    backup = {
        "saved_at": timestamp,
        "data": data
    }

    s3 = get_s3_client()

    s3.put_object(
        Bucket=bucket,
        Key="backups/latest.json",
        Body=json.dumps(backup, ensure_ascii=False).encode("utf-8"),
        ContentType="application/json"
    )

    return {
        "success": True,
        "message": "Backup saved to AWS S3",
        "key": "backups/latest.json",
        "saved_at": timestamp
    }
