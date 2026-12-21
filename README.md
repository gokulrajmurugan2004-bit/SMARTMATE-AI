
# SMARTMATE AI 🤖

SMARTMATE AI is an AI-powered personal assistant built using Python, FastAPI, and Google Gemini.

## Features

- AI-powered chat with streaming responses
- Chat history management
- Create new chats
- Rename and delete chats
- Copy AI responses
- Edit user messages
- Regenerate AI responses
- Stop response generation
- Voice input
- AI voice replies
- Dark and light themes
- PDF and TXT file upload
- Ask questions about uploaded documents
- Download chat conversations
- Mobile responsive interface

## Technologies Used

- Python
- FastAPI
- Google Gemini API
- HTML
- CSS
- JavaScript
- Jinja2
- Pypdf

## Installation

1. Clone the repository:

   git clone YOUR_GITHUB_REPOSITORY_URL

2. Navigate to the project folder:

   cd "SMARTMATE AI"

3. Create a virtual environment:

   python -m venv venv

4. Activate the virtual environment:

   venv\Scripts\activate

5. Install dependencies:

   pip install fastapi uvicorn python-dotenv google-genai jinja2 python-multipart pypdf

6. Create a `.env` file in the project folder:

   GEMINI_API_KEY=your_gemini_api_key

7. Start the application:

   uvicorn main:app --reload

8. Open in your browser:

   http://127.0.0.1:8000

## Security

Keep your Gemini API key private. Never upload your `.env` file to GitHub.

## Author

Gokulraj
