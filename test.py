# Save as test.py and run: python test.py

import boto3

client = boto3.client("bedrock-runtime")

response = client.converse(
    modelId="openai.gpt-oss-120b-1:0",
    messages=[{"role": "user", "content": [{"text": "In one sentence, what is Amazon Bedrock?"}]}],
    inferenceConfig={"maxTokens": 512},
)

print(response["output"]["message"]["content"][0]["text"])
usage = response["usage"]
print(f"\n[{usage['inputTokens']} in, {usage['outputTokens']} out]")