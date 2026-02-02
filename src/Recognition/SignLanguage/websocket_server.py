"""
WebSocket server for sign language recognition.
Receives hand landmarks from the frontend (extracted via MediaPipe JS),
runs the trained model, and returns the predicted letter.
"""

import asyncio
import websockets
import json
import pickle
import numpy as np
import os

# Get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# Load the trained model
model_path = os.path.join(SCRIPT_DIR, "model.p")
my_model_dictionary = pickle.load(open(model_path, "rb"))
model = my_model_dictionary["model"]

# Labels dictionary mapping model output to letters
labels_dict = {
    0: 'Space', 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G',
    8: 'H', 9: 'I', 10: 'K', 11: 'L', 12: 'M', 13: 'N', 14: 'O', 15: 'P',
    16: 'Q', 17: 'R', 18: 'S', 19: 'T', 20: 'U', 21: 'V', 22: 'W', 23: 'X',
    24: 'Y', 25: 'Z'
}

print("Model loaded successfully!")


def predict_letter(landmarks):
    """Run the trained model on hand landmarks."""
    try:
        prediction = model.predict([np.asarray(landmarks)])
        predicted_label = int(prediction[0])
        letter = labels_dict.get(predicted_label, "?")
        return {"letter": letter}
    except Exception as e:
        print(f"Error predicting: {e}")
        return {"error": str(e)}


async def handle_client(websocket):
    """Handle incoming WebSocket connections."""
    print("Client connected")

    try:
        async for message in websocket:
            try:
                data = json.loads(message)

                if data.get("type") == "landmarks":
                    landmarks = data.get("data")
                    if landmarks and len(landmarks) == 42:
                        result = predict_letter(landmarks)
                        await websocket.send(json.dumps(result))
                    else:
                        await websocket.send(json.dumps({"error": "Invalid landmarks data"}))

            except json.JSONDecodeError:
                await websocket.send(json.dumps({"error": "Invalid JSON"}))

    except websockets.exceptions.ConnectionClosed:
        print("Client disconnected")
    except Exception as e:
        print(f"Error: {e}")


async def main():
    """Start the WebSocket server."""
    print("Starting WebSocket server on ws://localhost:8765")
    print("Waiting for connections...")

    async with websockets.serve(handle_client, "0.0.0.0", 8765):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
