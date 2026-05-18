<h1 align="center">🧭 VisionAid</h1>

<p align="center">
AI-powered assistive navigation system with real-time obstacle detection, smart tracking, and voice guidance.
</p>

<p align="center">

![Next JS](https://img.shields.io/badge/Next.js-Frontend-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-UI_Framework-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Type_Safe-3178C6?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-Styling-38B2AC?style=for-the-badge&logo=tailwind-css)
![Python](https://img.shields.io/badge/Python-Backend-3776AB?style=for-the-badge&logo=python)
![YOLOv8](https://img.shields.io/badge/YOLOv8-Object_Detection-red?style=for-the-badge)
![FastAPI](https://img.shields.io/badge/FastAPI-API_Framework-009688?style=for-the-badge&logo=fastapi)
![OpenCV](https://img.shields.io/badge/OpenCV-Computer_Vision-5C3EE8?style=for-the-badge&logo=opencv)

</p>

---

## 🌟 Overview

VisionAid is an AI-powered assistive navigation application designed to help users navigate indoor environments using real-time computer vision and intelligent obstacle tracking.

The system uses a modern Next.js frontend combined with a YOLOv8-powered backend to detect nearby objects, estimate their distance, and provide navigation guidance through a futuristic real-time dashboard.

---

## ✨ Features

- 🎯 Real-Time Object Detection
- 🧠 Smart Object Tracking & Stabilization
- 📏 Distance Estimation
- 🗣 Voice Guidance & Spoken Alerts
- 🚧 Obstacle Prioritization System
- ⚡ Live Activity Feed
- 🎥 Webcam-Based Navigation
- 🎨 Modern Futuristic UI
- 🔍 Adjustable Detection Sensitivity
- 📡 FastAPI + YOLOv8 Integration
- 🖥 Responsive Interface

---

## 🛠 Technologies Used

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React

### Backend
- Python
- FastAPI
- YOLOv8
- OpenCV
- Ultralytics

---

## 🧰 Skill Icons

<p align="center">

<img src="https://skillicons.dev/icons?i=python,react,nextjs,typescript,tailwind,fastapi,opencv,git,github,vscode" />

</p>

---

## 📦 Installation

### Clone Repository

```bash
git clone https://github.com/gopalthakare/VisionAid-AI-Navigation.git
cd VisionAid-AI-Navigation
```

---

## 📦 Frontend Setup

### Install Dependencies

```bash
npm install
```

### Run Frontend

```bash
npm run dev
```

Frontend runs on:

```bash
http://localhost:3000
```

---

## ⚙ Backend Setup

### Navigate to Backend

```bash
cd backend
```

---

### Create Virtual Environment

### Windows

```bash
python -m venv venv
venv\Scripts\activate
```

### Linux / macOS

```bash
python3 -m venv venv
source venv/bin/activate
```

---

### Install Dependencies

```bash
pip install -r requirements.txt
```

---

### Run Backend

```bash
python main.py
```

Backend runs on:

```bash
http://localhost:8000
```

---

## 📁 Project Structure

```bash
VisionAid-AI-Navigation/
│
├── app/                     # Next.js app router
├── backend/                 # YOLOv8 + FastAPI backend
├── components/              # UI components
├── hooks/                   # Custom React hooks
├── lib/                     # Types and utility functions
├── public/                  # Assets and screenshots
│
├── .gitignore
├── components.json
├── next-env.d.ts
├── next.config.mjs
├── postcss.config.mjs
├── tsconfig.json
├── package.json
├── package-lock.json
└── README.md
```

---

## 📸 Screenshots

### Main Dashboard

![Main UI](public/main-ui.png)

---

### Chair Detection

![Chair Detection](public/chair-detection.png)

---

### Suitcase Detection

![Suitcase Detection](public/suitcase-detection.png)

---

## 🧠 How It Works

1. Webcam frames are captured from the frontend.
2. Frames are sent to the YOLOv8 backend.
3. Objects are detected and classified in real-time.
4. Distance estimation is calculated using reference object dimensions.
5. Smart tracking stabilizes detections across frames.
6. Navigation guidance and alerts are displayed live.

---

## 🚀 Future Improvements

- Outdoor Navigation Support
- Depth Estimation
- Mobile App Version
- Pathfinding Assistance
- Custom AI Models
- Voice Command Support
- Edge Device Optimization
- Multi-Language Voice Guidance

---

## 💡 Why This Project?

VisionAid was built to combine:

- artificial intelligence
- computer vision
- real-time navigation
- assistive technology
- modern UI/UX design

into a single intelligent navigation platform.

---

## 👨‍💻 Author

### Gopal Thakare

Python Developer | AI & Automation Enthusiast

- LinkedIn: https://www.linkedin.com/in/gopalthakare14/
- GitHub: https://github.com/gopalthakare

---

## 📄 License

This project is licensed under the MIT License.