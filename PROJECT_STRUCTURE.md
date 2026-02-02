# Project Structure

```
myfirstproject/
│
├── backend/                          # Backend directory
│   └── plan.md                      # Backend planning document
│
├── firebase/                         # Firebase configuration and utilities
│   ├── auth.js                      # Firebase authentication utilities
│   ├── firebaseConfig.js            # Firebase configuration
│   ├── firestore.js                 # Firestore database utilities
│   ├── rules.firestore              # Firestore security rules
│   └── seedData.js                  # Seed data for database
│
├── src/                              # Source code directory
│   ├── css/                         # Stylesheets
│   │   ├── common.css               # Common/shared styles
│   │   ├── dashboard.css            # Dashboard page styles
│   │   ├── home.css                 # Home page styles
│   │   ├── lesson.css               # Lesson page styles
│   │   ├── login.css                # Login page styles
│   │   ├── profile.css              # Profile page styles
│   │   ├── progress.css             # Progress page styles
│   │   ├── register.css             # Registration page styles
│   │   └── settings.css             # Settings page styles
│   │
│   ├── js/                          # JavaScript files
│   │   ├── common.js                # Common/shared JavaScript utilities
│   │   ├── dashboard.js             # Dashboard page logic
│   │   ├── home.js                  # Home page logic
│   │   ├── lesson.js                # Lesson page logic
│   │   ├── login.js                 # Login page logic
│   │   ├── profile.js               # Profile page logic
│   │   ├── progress.js              # Progress page logic
│   │   ├── register.js              # Registration page logic
│   │   └── settings.js              # Settings page logic
│   │
│   ├── pages/                       # HTML pages
│   │   ├── index.html               # Home/index page
│   │   ├── dashboard.html           # Dashboard page
│   │   ├── lesson.html              # Lesson page
│   │   ├── login.html               # Login page
│   │   ├── profile.html             # Profile page
│   │   ├── progress.html            # Progress page
│   │   ├── register.html            # Registration page
│   │   └── settings.html            # Settings page
│   │
│   ├── Recognition/                 # Sign language recognition module
│   │   └── SignLanguage/            # Sign language detection
│   │       ├── .idea/               # IntelliJ IDEA configuration
│   │       │   ├── .gitignore
│   │       │   ├── inspectionProfiles/
│   │       │   │   └── profiles_settings.xml
│   │       │   ├── misc.xml
│   │       │   ├── modules.xml
│   │       │   └── SignLanguage.iml
│   │       │
│   │       ├── data/                # Training/dataset images
│   │       │   ├── 9/               # Class 9 images
│   │       │   │   └── *.jpg        # Multiple image files
│   │       │   ├── 18/              # Class 18 images
│   │       │   │   └── *.jpg        # Multiple image files
│   │       │   └── 24/              # Class 24 images
│   │       │       └── *.jpg        # Multiple image files
│   │       │
│   │       ├── creating_dataset.py  # Script for creating dataset
│   │       ├── creating_images.py   # Script for creating images
│   │       └── hand_landmarker.task # Hand landmark detection model
│   │
│   └── firebase.js                  # Firebase initialization/utilities
│
├── .gitignore                       # Git ignore rules
├── package.json                     # Node.js dependencies and scripts
├── package-lock.json                # Locked dependency versions
├── vite.config.js                   # Vite build configuration
└── README.md                        # Project documentation
```

## Project Overview

**Project Name:** SignLingo  
**Description:** Sign language learning app with motion detection  
**Build Tool:** Vite  
**Framework:** Vanilla JavaScript (no framework)

## Key Directories

- **`src/`** - Main source code directory containing frontend code
- **`firebase/`** - Firebase backend configuration and utilities
- **`backend/`** - Backend planning and documentation
- **`src/Recognition/`** - Sign language recognition module with Python scripts and ML models

## Technology Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Firebase (Authentication, Firestore)
- **Build Tool:** Vite
- **ML/AI:** MediaPipe Hand Landmarker (hand_landmarker.task)
- **Python:** For sign language recognition scripts

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
