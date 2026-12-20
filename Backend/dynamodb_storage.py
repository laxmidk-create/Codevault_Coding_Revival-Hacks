
import os
import boto3
from datetime import datetime, timezone
from uuid import uuid4

def get_dynamodb_table():
    dynamodb = boto3.resource(
        "dynamodb",
        region_name=os.getenv("AWS_REGION", "ap-south-1"),
        aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
        aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY")
    )

    return dynamodb.Table("CodeVaultRecords")


def save_record(user_id, record_type, content):
    table = get_dynamodb_table()

    record = {
        "userId": user_id,
        "recordId": str(uuid4()),
        "recordType": record_type,
        "content": content,
        "createdAt": datetime.now(timezone.utc).isoformat()
    }

    table.put_item(Item=record)

    return record
