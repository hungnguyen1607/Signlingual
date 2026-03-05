# websocket server for sign language recognition
# gets hand landmarks from frontend, runs the model, returns predicted letter

import asyncio
import websockets
import json
import pickle
import numpy as np
import os

# get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

# load the trained model
model_path = os.path.join(SCRIPT_DIR, "model.p")
my_model_dictionary = pickle.load(open(model_path, "rb"))
model = my_model_dictionary["model"]

# labels dictionary mapping model output to letters
labels_dict = {
    0: 'Space', 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G',
    8: 'H', 9: 'I', 10: 'K', 11: 'L', 12: 'M', 13: 'N', 14: 'O', 15: 'P',
    16: 'Q', 17: 'R', 18: 'S', 19: 'T', 20: 'U', 21: 'V', 22: 'W', 23: 'X',
    24: 'Y', 25: 'Z'
}

print("Model loaded successfully!")


def predict_letter(landmarks):
    # runs model on landmarks, returns confidence
    try:
        probabilities = model.predict_proba([np.asarray(landmarks)])[0]
        predicted_label = int(np.argmax(probabilities))
        confidence = float(probabilities[predicted_label])
        letter = labels_dict.get(predicted_label, "?")
        return {
            "letter": letter,
            "confidence": round(confidence * 100, 1)  # e.g., 87.5
        }
    except Exception as e:
        print(f"Error predicting: {e}")
        return {"error": str(e)}


async def handle_client(websocket):
    print("Client connected")

    try:
        async for message in websocket: # check to see if messages are correct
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
    # starts the websocket server
    print("Starting WebSocket server on ws://localhost:8765")
    print("Waiting for connections...")

    async with websockets.serve(handle_client, "0.0.0.0", 8765):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
