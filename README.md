# LeadMiner CRM v4

LeadMiner CRM is a high-performance lead generation and management tool designed to extract business data from Google Maps with 100% accuracy and maximum efficiency.

## 🚀 Key Features

- **100% Data Accuracy**: Unlike traditional DOM scraping, LeadMiner intercepts network responses to capture raw JSON payloads directly from Google Maps.
- **High-Speed Extraction**: Optimized for fast data retrieval, allowing you to build large lead databases in minutes.
- **Modern Web Interface**: A sleek, responsive dashboard built with React and Vite for a premium user experience.
- **Robust Backend**: Python-based API server with SQLite integration for reliable data persistence.
- **Resilient Architecture**: Designed to be immune to dynamic UI changes on Google Maps, ensuring long-term stability.

## 🛠️ Architecture

- **Frontend**: Vite + React + Vanilla CSS (Modern, fast, and responsive)
- **Backend**: Python (FastAPI/Server)
- **Database**: SQLite (Local storage for leads)
- **Extraction Engine**: Network Response Interception (No more broken DOM selectors)

## 📋 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)
- [Python 3.8+](https://www.python.org/)

### Installation

1.  **Frontend Setup**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

2.  **Backend Setup**:
    ```bash
    cd backend
    # (Optional) Create a virtual environment
    python -m venv venv
    ./venv/Scripts/activate # On Windows
    pip install -r requirements.txt # If you have one
    python server.py
    ```

3.  **Run with start.bat**:
    Simply run the `start.bat` file in the root directory to launch both services.

## 📄 License

This project is for private use by LeadMiner-CRM developers.
