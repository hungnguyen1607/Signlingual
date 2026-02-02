#Testing the classifier
import os
import pickle
import cv2
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

import mediapipe as mp
import numpy as np
import matplotlib.pyplot as plt
import cv2

my_model_dictionary = pickle.load(open("./model.p", "rb"))
model = my_model_dictionary["model"]

cap = cv2.VideoCapture(0)

mp_hands = mp.tasks.vision.HandLandmarksConnections
mp_drawing = mp.tasks.vision.drawing_utils
mp_drawing_styles = mp.tasks.vision.drawing_styles

DATA_DIR = './data'
base_options = python.BaseOptions(model_asset_path='hand_landmarker.task')
options = vision.HandLandmarkerOptions(base_options=base_options,
                                           num_hands=2)

detector = vision.HandLandmarker.create_from_options(options)

labels_dict = {0: 'Space', 20 : 'A', 2:'B', 3:'C', 4:'D', 5:'E', 6:'F', 7:'G', 8:'H', 9:'I', 10:'K', 11:'L', 12:'L', 13:'N', 14:'N', 15:'O', 16:'P', 17:'Q', 18:'R', 19:'S', 21: "U", 22:"V", 23:"W", 24:"X", 25: "Y", 1:"A"}

while True:

    data_for_frame = []

    ret, frame = cap.read()

    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
    # Detecting landmarks on the hand picture
    detection_result = detector.detect(image)
    if detection_result.hand_landmarks:
        for hand_landmarks in detection_result.hand_landmarks:
            mp_drawing.draw_landmarks(frame,
                                      hand_landmarks,
                                      mp_hands.HAND_CONNECTIONS,
                                      mp_drawing_styles.get_default_hand_landmarks_style(),
                                      mp_drawing_styles.get_default_hand_connections_style())

        for hand_landmarks in detection_result.hand_landmarks:
            for i in range(len(hand_landmarks)):
                x = hand_landmarks[i].x
                y = hand_landmarks[i].y
                data_for_frame.append(x)
                data_for_frame.append(y)

        prediction = model.predict([np.asarray(data_for_frame)])
        char = labels_dict[int(prediction[0])]
        print(char)

    cv2.imshow('frame', frame)
    cv2.waitKey(1)

cap.release()
cv2.destroyAllWindows()

