# 🚀 CodeVault – Your Code. Your Learning. Your Revival.

**An AI-powered coding revision and learning platform that helps students rediscover, understand, and master the code they've already written.**

🌐 **Live Demo:** https://codevault-dfg.pages.dev/  
💻 **GitHub Repository:** https://github.com/laxmidk-create/Codevault_Coding_Revival-Hacks

---

## 📌 About the Project

Students spend hours writing programs and learning programming concepts, but often struggle to remember them after examinations or semester breaks. Their code gets scattered across folders, files, and repositories, making revision difficult and time-consuming.

Most coding platforms focus on teaching new problems. CodeVault focuses on something different: helping students revisit, understand, and practice their own previously written code.

CodeVault transforms existing programs into personalized, interactive learning resources using AI.

## 🎯 Problem Statement

- Students forget programming concepts after long study breaks.
- Previously written programs are scattered across different locations.
- Reading old code does not always help students understand its logic.
- Students lack personalized revision and practice based on their own code.
- Preparing for coding examinations and technical vivas can be challenging.

## 💡 Our Solution

CodeVault brings code organization, AI-powered learning, revision, and coding practice together in one platform.

## ✨ Key Features

- **AI Coding Teacher:** Explains existing code in simple, beginner-friendly language.
- **Step-by-Step Dry Run:** Helps students understand program execution and variable changes.
- **Active Recall:** Generates questions to strengthen memory and understanding.
- **MCQ Quizzes:** Tests programming knowledge through interactive questions.
- **Viva Preparation:** Generates technical viva questions and supports answer evaluation.
- **Coding Challenges:** Helps students practice concepts by writing solutions and testing them against test cases.
- **Personal Code Library:** Provides an organized space to save and revisit programming work.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| AI Integration | Groq API |
| Cloud Authentication | Amazon Cognito |
| Cloud Storage | Amazon S3 |
| AWS SDK | Boto3 |
| Access Management | AWS IAM |
| Deployment | Cloudflare Pages |

## ☁️ AWS Integration

AWS provides the authentication and cloud-storage foundation of CodeVault.

- **Amazon Cognito:** Used for user authentication, including configured Google sign-in.
- **Amazon S3:** Configured for cloud storage and backup operations.
- **AWS IAM:** Manages permissions for accessing AWS resources.
- **Boto3:** Python SDK used by the backend to interact with AWS services.

Groq powers the AI-based learning features, while AWS supports cloud-related functionality.

## 🖥️ Project Screenshots



## ⚙️ Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/laxmidk-create/Codevault_Coding_Revival-Hacks.git
cd Codevault_Coding_Revival-Hacks
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Start the frontend

```bash
npm run dev
```

### 4. Set up the backend

Navigate to the backend directory and install the required Python packages:

```bash
pip install -r requirements.txt
```

Configure the required environment variables locally using a `.env` file. Never upload API keys or AWS credentials to GitHub.

Start the FastAPI backend using the appropriate entry point for your project:

```bash
uvicorn main:app --reload --port 8001
```

The backend API documentation can be accessed at:

`http://127.0.0.1:8001/docs`

**Note:** AI features require a running backend and a valid Groq API key. Update the frontend API configuration to point to the backend address when deploying or running the application.

## 🚀 Future Improvements

- Publicly hosted backend with reliable API connectivity.
- Improved code execution and automated test-case evaluation.
- Support for more programming languages.
- Enhanced personalized learning recommendations.
- Collaborative code revision and learning spaces.

## 🎓 Target Users

- College students learning programming.
- Beginners revising programming fundamentals.
- Students preparing for practical examinations and technical interviews.
- Self-learners who want to organize and improve their coding skills.

## ❤️ Our Vision

We believe learning programming should not mean starting from zero every time.

**CodeVault doesn't just teach you new code. It helps you rediscover, understand, and master the code you've already written.**

---

**Built for Winter Hacks | Bharat Builds Tour 2026**
