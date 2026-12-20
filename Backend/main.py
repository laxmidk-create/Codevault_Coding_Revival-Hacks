from aws_storage import upload_backup
import asyncio
import httpx

from typing import Literal
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
class AWSBackupRequest(BaseModel):
    data: dict
from app import reply


# --------------------------------------------------
# FASTAPI APP
# --------------------------------------------------

app = FastAPI(
    title="CodeVault AI API",
    description="CodeVault AI Teacher and Coding Practice API",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
   
    allow_origins=[
    "http://localhost:5173",
    "https://codevault-dfg.pages.dev",
],
allow_origin_regex=r"https://.*\.codevault-dfg\.pages\.dev",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ChatRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=20000)

class ConceptDetectionRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(
        ..., min_length=1, max_length=20000
    )

class ActiveRecallRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(..., min_length=1, max_length=20000)
    question_type: Literal[
        "predict_output",
        "fill_blanks",
        "find_bug",
        "explain_code",
        "coding_challenge"
    ]
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
    question_count: int = Field(default=5, ge=1, le=10)


class AnswerEvaluationRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(..., min_length=1, max_length=20000)
    question: str = Field(..., min_length=1, max_length=5000)
    expected_answer: str = Field(..., min_length=1, max_length=10000)
    explanation: str = Field(default="", max_length=10000)
    user_answer: str = Field(..., min_length=1, max_length=10000)

class VivaQuestionRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(..., min_length=1, max_length=20000)
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"


class VivaAnswerRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(..., min_length=1, max_length=20000)
    question: str = Field(..., min_length=1, max_length=5000)
    expected_answer: str = Field(..., min_length=1, max_length=10000)
    user_answer: str = Field(..., min_length=1, max_length=10000)

class CodeRevivalRequest(BaseModel):
    language: str
    notebook_title: str
    notebook_content: str = Field(
        ..., min_length=1, max_length=20000
    )
    challenge_type: Literal[
        "predict_output",
        "fill_blanks",
        "find_bug",
        "rebuild_program"
    ]
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
class CodeRunRequest(BaseModel):
    language: Literal["C", "C++", "Python", "Java"]
    source_code: str = Field(..., min_length=1, max_length=20000)
    stdin: str = Field(default="", max_length=10000)


class TestCase(BaseModel):
    input: str = ""
    expected_output: str


class CodeSubmitRequest(CodeRunRequest):
    test_cases: list[TestCase] = Field(..., min_length=1, max_length=20)


# --------------------------------------------------
# JUDGE0 CONFIGURATION
# --------------------------------------------------

JUDGE0_URL = "https://ce.judge0.com"

LANGUAGE_IDS = {
    "C": 50,
    "C++": 54,
    "Java": 62,
    "Python": 71,
}


# --------------------------------------------------
# JUDGE0 EXECUTION HELPER
# --------------------------------------------------

async def execute_code(language: str, source_code: str, stdin: str):

    payload = {
        "language_id": LANGUAGE_IDS[language],
        "source_code": source_code,
        "stdin": stdin,
        "cpu_time_limit": 2,
        "wall_time_limit": 5,
        "memory_limit": 128000
    }

    async with httpx.AsyncClient(timeout=30) as client:

        try:
            response = await client.post(
                f"{JUDGE0_URL}/submissions",
                params={
                    "base64_encoded": "false",
                    "wait": "false"
                },
                json=payload
            )

            response.raise_for_status()
            token = response.json()["token"]

            # Wait for Judge0 to finish execution.
            for _ in range(30):

                await asyncio.sleep(0.5)

                result_response = await client.get(
                    f"{JUDGE0_URL}/submissions/{token}",
                    params={"base64_encoded": "false"}
                )

                result_response.raise_for_status()
                result = result_response.json()

                status = result.get("status", {})
                status_id = status.get("id")

                # 1 = In Queue, 2 = Processing
                if status_id not in [1, 2]:
                    return result

            raise HTTPException(
                status_code=504,
                detail="Code execution timed out."
            )

        except httpx.HTTPStatusError as error:
            print("JUDGE0 HTTP ERROR:", error)
            raise HTTPException(
                status_code=502,
                detail="Code execution service returned an error."
            )

        except httpx.RequestError as error:
            print("JUDGE0 CONNECTION ERROR:", error)
            raise HTTPException(
                status_code=503,
                detail="Could not connect to code execution service."
            )


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "success": True,
        "message": "CodeVault Backend is running!"
    }


# --------------------------------------------------
# AI CODE EXPLANATION
# --------------------------------------------------

@app.post("/api/ai/explain")
def explain_code(request: ChatRequest):

    try:
        answer = reply(request.prompt)

        return {
            "success": True,
            "answer": answer
        }

    except Exception as error:
        print("CODE EXPLANATION ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="AI explanation failed."
        )


# --------------------------------------------------
# AI CONCEPT DETECTION
# --------------------------------------------------

@app.post("/api/ai/detect-concepts")
def detect_concepts(request: ConceptDetectionRequest):

    prompt = f"""
You are CodeVault, an expert programming teacher.

Analyse the student's notebook and identify the programming
concepts actually present in their code and notes.

NOTEBOOK: {request.notebook_title}
LANGUAGE: {request.language}

NOTEBOOK CONTENT:
{request.notebook_content}

INSTRUCTIONS:
1. Identify only concepts supported by the notebook.
2. Do not invent concepts that are not present.
3. Detect both basic and advanced concepts where applicable.
4. Explain every concept in beginner-friendly language.
5. Give a short evidence snippet or reference from the notebook.
6. Suggest useful tags for organizing this notebook.
7. Recommend related concepts the student can learn next.
8. Avoid duplicate concepts.

Return ONLY valid JSON in this structure:

{{
  "concepts": [
    {{
      "name": "Loops",
      "category": "Control Flow",
      "explanation": "Loops repeat a block of code while a condition is satisfied or for a fixed number of iterations.",
      "evidence": "for(int i = 0; i < 5; i++)",
      "difficulty": "Beginner"
    }}
  ],
  "suggested_tags": [
    "loops",
    "control-flow",
    "iteration"
  ],
  "related_concepts": [
    "Nested Loops",
    "Loop Control Statements"
  ],
  "summary": "This notebook introduces iteration using loops."
}}

Use these difficulty values only:
Beginner, Intermediate, Advanced.

If no concepts can be identified, return an empty concepts array.
Do not include Markdown or text outside the JSON.
"""

    try:
        import json

        answer = reply(prompt)
        cleaned_answer = answer.strip()

        if cleaned_answer.startswith("```"):
            cleaned_answer = cleaned_answer.split("\n", 1)[-1]
            cleaned_answer = cleaned_answer.rsplit("```", 1)[0].strip()

        result = json.loads(cleaned_answer)

        required_fields = [
            "concepts",
            "suggested_tags",
            "related_concepts",
            "summary"
        ]

        if not all(field in result for field in required_fields):
            raise ValueError("Incomplete concept detection response.")

        if not isinstance(result["concepts"], list):
            raise ValueError("Invalid concepts format.")

        return {
            "success": True,
            "analysis": result
        }

    except Exception as error:
        print("CONCEPT DETECTION ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not detect programming concepts. Please try again."
        )

# --------------------------------------------------
# ACTIVE RECALL
# --------------------------------------------------

@app.post("/api/ai/active-recall")
def generate_active_recall(request: ActiveRecallRequest):

    question_names = {
        "predict_output": "Predict the Output",
        "fill_blanks": "Fill in the Blanks",
        "find_bug": "Find the Bug",
        "explain_code": "Explain the Code",
        "coding_challenge": "Coding Challenge"
    }

    prompt = f"""
You are CodeVault, an expert programming tutor.

Create {request.question_count} original practice questions
using ONLY the concepts and code provided below.

Notebook: {request.notebook_title}
Programming Language: {request.language}
Question Type: {question_names[request.question_type]}
Difficulty: {request.difficulty}

NOTEBOOK CONTENT:
{request.notebook_content}

INSTRUCTIONS:
1. Questions must be based on the supplied notebook.
2. Use beginner-friendly language.
3. Do not invent concepts unrelated to the notebook.
4. Include correct answers and detailed explanations.
5. For coding challenges, include clear problem statements,
   input/output examples and constraints.
6. Make questions progressively challenging.

OUTPUT FORMAT:

Question 1: [Question]

Answer: [Correct answer]

Explanation: [Detailed explanation]

Repeat this format for every question.

Do not include introductory or concluding text.
"""

    try:
        answer = reply(prompt)

        return {
            "success": True,
            "question_type": request.question_type,
            "difficulty": request.difficulty,
            "questions": answer
        }

    except Exception as error:
        print("ACTIVE RECALL ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not generate Active Recall questions."
        )
    
# --------------------------------------------------
# ACTIVE RECALL ANSWER EVALUATION
# --------------------------------------------------

@app.post("/api/ai/evaluate-answer")
def evaluate_active_recall_answer(request: AnswerEvaluationRequest):

    prompt = f"""
You are CodeVault, a strict but supportive programming examiner.

Evaluate the student's answer using the question and expected answer.

NOTEBOOK: {request.notebook_title}
LANGUAGE: {request.language}

NOTEBOOK CONTENT:
{request.notebook_content}

QUESTION:
{request.question}

EXPECTED ANSWER:
{request.expected_answer}

EXPLANATION:
{request.explanation}

STUDENT'S ANSWER:
{request.user_answer}

EVALUATION RULES:
1. Evaluate based on conceptual correctness.
2. Give partial marks when the answer is partially correct.
3. Do not give marks for unrelated or meaningless answers.
4. Be encouraging but honest.
5. Explain exactly what is correct and what is missing.
6. For programming questions, consider logic and syntax.
7. Do not assume the student is correct without checking.

Return ONLY valid JSON in this exact structure:

{{
    "verdict": "Correct",
    "score": 8,
    "max_score": 10,
    "feedback": "Your answer is mostly correct.",
    "correct_points": [
        "Point understood correctly"
    ],
    "missing_points": [
        "Important point missing"
    ],
    "improved_answer": "A better version of the answer.",
    "explanation": "A beginner-friendly explanation."
}}

Verdict must be exactly one of:
Correct, Partially Correct, Incorrect.

Score must be an integer between 0 and 10.
"""

    try:
        answer = reply(prompt)

        import json

        cleaned_answer = answer.strip()

        if cleaned_answer.startswith("```"):
            cleaned_answer = cleaned_answer.split("\n", 1)[-1]
            cleaned_answer = cleaned_answer.rsplit("```", 1)[0].strip()

        evaluation = json.loads(cleaned_answer)

        required_fields = [
            "verdict",
            "score",
            "max_score",
            "feedback",
            "correct_points",
            "missing_points",
            "improved_answer",
            "explanation"
        ]

        if not all(field in evaluation for field in required_fields):
            raise ValueError("AI evaluation response is incomplete.")

        if evaluation["verdict"] not in [
            "Correct",
            "Partially Correct",
            "Incorrect"
        ]:
            raise ValueError("Invalid evaluation verdict.")

        evaluation["score"] = max(
            0, min(10, int(evaluation["score"]))
        )

        return {
            "success": True,
            "evaluation": evaluation
        }

    except Exception as error:
        print("ANSWER EVALUATION ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not evaluate your answer. Please try again."
        )


# --------------------------------------------------
# VIVA SIMULATOR - GENERATE QUESTION
# --------------------------------------------------

@app.post("/api/ai/viva")
def generate_viva_question(request: VivaQuestionRequest):

    prompt = f"""
You are CodeVault, an experienced programming viva examiner.

Conduct a realistic programming viva for a college student.

NOTEBOOK: {request.notebook_title}
PROGRAMMING LANGUAGE: {request.language}
DIFFICULTY: {request.difficulty}

STUDENT'S NOTEBOOK:
{request.notebook_content}

YOUR TASK:
Generate exactly ONE viva question based on the student's notebook.

RULES:
1. Ask about concepts, logic, syntax, output, or implementation.
2. Ask only about topics supported by the notebook.
3. Make the question suitable for the selected difficulty.
4. Avoid simple definition-only questions every time.
5. Ask questions that test actual understanding.
6. Do not reveal the answer in the question.
7. Keep the question clear and beginner-friendly.

Return ONLY valid JSON in this structure:

{{
    "question": "Why is a loop used in this program?",
    "topic": "Loops",
    "expected_answer": "A loop repeats a block of code...",
    "explanation": "A loop helps avoid writing the same statements repeatedly.",
    "difficulty": "{request.difficulty}"
}}

Do not include Markdown or text outside the JSON.
"""

    try:
        import json

        answer = reply(prompt)
        cleaned_answer = answer.strip()

        if cleaned_answer.startswith("```"):
            cleaned_answer = cleaned_answer.split("\n", 1)[-1]
            cleaned_answer = cleaned_answer.rsplit("```", 1)[0].strip()

        result = json.loads(cleaned_answer)

        required_fields = [
            "question",
            "topic",
            "expected_answer",
            "explanation",
            "difficulty"
        ]

        if not all(field in result for field in required_fields):
            raise ValueError("Incomplete viva question response.")

        return {
            "success": True,
            "viva_question": result
        }

    except Exception as error:
        print("VIVA QUESTION ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not generate a viva question. Please try again."
        )


# --------------------------------------------------
# VIVA SIMULATOR - EVALUATE ANSWER
# --------------------------------------------------

@app.post("/api/ai/viva/evaluate")
def evaluate_viva_answer(request: VivaAnswerRequest):

    prompt = f"""
You are CodeVault, a strict but supportive college programming viva examiner.

Evaluate the student's answer.

NOTEBOOK: {request.notebook_title}
LANGUAGE: {request.language}

NOTEBOOK CONTENT:
{request.notebook_content}

VIVA QUESTION:
{request.question}

EXPECTED ANSWER:
{request.expected_answer}

STUDENT'S ANSWER:
{request.user_answer}

EVALUATION RULES:
1. Check conceptual understanding, not just exact wording.
2. Accept technically correct alternative explanations.
3. Give partial marks for partially correct answers.
4. Identify incorrect assumptions and missing concepts.
5. Be honest, supportive, and beginner-friendly.
6. Do not award marks for unrelated answers.
7. Explain how the student can improve.

Return ONLY valid JSON in this structure:

{{
    "verdict": "Partially Correct",
    "score": 6,
    "max_score": 10,
    "feedback": "You understand the basic idea, but missed an important detail.",
    "correct_points": [
        "You correctly explained the main purpose."
    ],
    "missing_points": [
        "You did not explain how the loop condition works."
    ],
    "ideal_answer": "A complete and technically correct answer...",
    "improvement_tip": "Explain the condition and iteration step separately."
}}

Verdict must be exactly one of:
Correct, Partially Correct, Incorrect.

Score must be an integer between 0 and 10.
Do not include Markdown or text outside the JSON.
"""

    try:
        import json

        answer = reply(prompt)
        cleaned_answer = answer.strip()

        if cleaned_answer.startswith("```"):
            cleaned_answer = cleaned_answer.split("\n", 1)[-1]
            cleaned_answer = cleaned_answer.rsplit("```", 1)[0].strip()

        evaluation = json.loads(cleaned_answer)

        required_fields = [
            "verdict",
            "score",
            "max_score",
            "feedback",
            "correct_points",
            "missing_points",
            "ideal_answer",
            "improvement_tip"
        ]

        if not all(field in evaluation for field in required_fields):
            raise ValueError("Incomplete viva evaluation response.")

        if evaluation["verdict"] not in [
            "Correct",
            "Partially Correct",
            "Incorrect"
        ]:
            raise ValueError("Invalid viva verdict.")

        evaluation["score"] = max(
            0, min(10, int(evaluation["score"]))
        )

        return {
            "success": True,
            "evaluation": evaluation
        }

    except Exception as error:
        print("VIVA EVALUATION ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not evaluate the viva answer. Please try again."
        )

# --------------------------------------------------
# CODE REVIVAL MODE - GENERATE CHALLENGE
# --------------------------------------------------

@app.post("/api/ai/code-revival")
def generate_code_revival(request: CodeRevivalRequest):

    challenge_names = {
        "predict_output": "Predict the Output",
        "fill_blanks": "Complete the Missing Code",
        "find_bug": "Find and Fix the Bug",
        "rebuild_program": "Rebuild the Program"
    }

    prompt = f"""
You are CodeVault, an expert programming mentor.

Your task is to revive a student's previously written code
by creating one practical coding challenge.

NOTEBOOK: {request.notebook_title}
LANGUAGE: {request.language}
DIFFICULTY: {request.difficulty}
CHALLENGE TYPE: {challenge_names[request.challenge_type]}

STUDENT'S ORIGINAL NOTEBOOK:
{request.notebook_content}

IMPORTANT RULES:

1. Base the challenge on concepts and programming techniques
   actually present in the student's notebook.
2. Do not create unrelated questions.
3. Preserve the original programming language.
4. Make the challenge suitable for the selected difficulty.
5. Use clear instructions understandable by a beginner.
6. Do not reveal the solution in the question.
7. Include a correct expected answer and explanation for
   evaluation by CodeVault.
8. For coding challenges, provide meaningful test cases.

CHALLENGE TYPE INSTRUCTIONS:

- predict_output:
  Show a code snippet and ask the student to predict its output.
  Put the snippet in challenge_code.

- fill_blanks:
  Show code with important statements replaced by _____.
  Put this incomplete code in challenge_code.

- find_bug:
  Show code containing at least one genuine logical or
  programming error. Put the buggy code in challenge_code.

- rebuild_program:
  Give a programming problem based on the notebook.
  Provide a starter template in starter_code.
  Include test cases.

Return ONLY valid JSON in this structure:

{{
  "title": "Predict the Output",
  "topic": "Loops",
  "question": "What will this program print?",
  "instructions": "Trace the loop carefully.",
  "challenge_code": "for(int i=0; i<3; i++)...",
  "starter_code": "",
  "expected_answer": "0 1 2",
  "explanation": "The loop executes three times...",
  "test_cases": [
    {{
      "input": "",
      "expected_output": "0 1 2"
    }}
  ]
}}

For fields that do not apply, return an empty string.
For challenges without test cases, return an empty array.
Do not include Markdown or text outside JSON.
"""

    try:
        import json

        answer = reply(prompt)
        cleaned_answer = answer.strip()

        if cleaned_answer.startswith("```"):
            cleaned_answer = cleaned_answer.split("\n", 1)[-1]
            cleaned_answer = cleaned_answer.rsplit("```", 1)[0].strip()

        result = json.loads(cleaned_answer)

        required_fields = [
            "title",
            "topic",
            "question",
            "instructions",
            "challenge_code",
            "starter_code",
            "expected_answer",
            "explanation",
            "test_cases"
        ]

        if not all(field in result for field in required_fields):
            raise ValueError("Incomplete Code Revival response.")

        if not isinstance(result["test_cases"], list):
            raise ValueError("Invalid test cases format.")

        if not result["question"] or not result["expected_answer"]:
            raise ValueError("Challenge question or answer is missing.")

        return {
            "success": True,
            "challenge_type": request.challenge_type,
            "difficulty": request.difficulty,
            "challenge": result
        }

    except Exception as error:
        print("CODE REVIVAL ERROR:", error)

        raise HTTPException(
            status_code=500,
            detail="Could not generate a Code Revival challenge."
        )

# --------------------------------------------------
# RUN CODE
# --------------------------------------------------

@app.post("/api/code/run")
async def run_code(request: CodeRunRequest):

    result = await execute_code(
        request.language,
        request.source_code,
        request.stdin
    )

    return {
        "success": True,
        "output": result.get("stdout"),
        "stderr": result.get("stderr"),
        "compile_output": result.get("compile_output"),
        "status": result.get("status", {}).get("description"),
        "time": result.get("time"),
        "memory": result.get("memory")
    }


# --------------------------------------------------
# SUBMIT CODE
# --------------------------------------------------

@app.post("/api/code/submit")
async def submit_code(request: CodeSubmitRequest):

    results = []

    for index, test in enumerate(request.test_cases, start=1):

        result = await execute_code(
            request.language,
            request.source_code,
            test.input
        )

        status = result.get("status", {}).get("description")
        actual_output = (result.get("stdout") or "").strip()
        expected_output = test.expected_output.strip()

        passed = (
            status == "Accepted"
            and actual_output == expected_output
        )

        results.append({
            "test_case": index,
            "passed": passed,
            "expected_output": expected_output,
            "actual_output": actual_output,
            "status": status,
            "stderr": result.get("stderr"),
            "compile_output": result.get("compile_output")
        })

    passed_count = sum(item["passed"] for item in results)

    return {
        "success": True,
        "verdict": (
            "Accepted"
            if passed_count == len(results)
            else "Wrong Answer"
        ),
        "passed": passed_count,
        "total": len(results),
        "results": results
    }
@app.post("/api/aws/backup")
async def create_aws_backup(request: AWSBackupRequest):
    try:
        result = upload_backup(request.data)
        return result

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"AWS backup failed: {str(e)}"
        )

    
class SaveRecordRequest(BaseModel):
    userId: str
    recordType: str
    content: dict



@app.post("/api/records/save")
def save_user_record(request: SaveRecordRequest):
    try:
        record = save_record(
            user_id=request.userId,
            record_type=request.recordType,
            content=request.content
        )

        return {
            "success": True,
            "message": "Record saved successfully",
            "record": record
        }

    except Exception as e:
        print("DYNAMODB ERROR:", repr(e), flush=True)
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
