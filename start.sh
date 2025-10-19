#!/bin/bash

echo "Starting Resume Genius Application..."
echo

echo "Starting Backend Server..."
cd backend && uvicorn server:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "Waiting 2 seconds for backend to initialize..."
sleep 2

echo "Starting Frontend Server..."
cd ../frontend && npm start -- --disable-eslint &
FRONTEND_PID=$!

echo
echo "Both servers are starting..."
echo "Backend: http://localhost:8000"
echo "Frontend: http://localhost:3000 (or check the console for port)"
echo
echo "Press Ctrl+C to stop both servers"

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
