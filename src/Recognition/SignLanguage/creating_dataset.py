import os
import cv2
import pickle
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

import mediapipe as mp
import numpy as np
import matplotlib.pyplot as plt

mp_hands = mp.tasks.vision.HandLandmarksConnections
mp_drawing = mp.tasks.vision.drawing_utils
mp_drawing_styles = mp.tasks.vision.drawing_styles

DATA_DIR = './data'
base_options = python.BaseOptions(model_asset_path='hand_landmarker.task')
options = vision.HandLandmarkerOptions(base_options=base_options,
                                       num_hands=2)
detector = vision.HandLandmarker.create_from_options(options)

data=[]
labels=[]

for dir_ in os.listdir(DATA_DIR):
    for img_path in os.listdir(os.path.join(DATA_DIR, dir_)):

        data_for_image =[]
        img=cv2.imread(os.path.join(DATA_DIR, dir_, img_path))
        #Convert BGR to RGB to work with mediapipe
        img_rgb=cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=img_rgb)
        #Detecting landmarks on the hand picture
        detection_result = detector.detect(image)

        #Cleaning up the result from the detection result and keeping only the x and y coordinate and dir
        for hand_landmarks in detection_result.hand_landmarks:
            for i in range(len(hand_landmarks)):
                x = hand_landmarks[i].x
                y = hand_landmarks[i].y
                data_for_image.append(x)
                data_for_image.append(y)

        data.append(data_for_image)
        labels.append(dir_)
        # image = mp.Image(image_format=mp.ImageFormat.SRGB, data=img_rgb)
        # detection_result = detector.detect(image)
        #
        # annotated_image = draw_landmarks_on_image(image.numpy_view(), detection_result)
        # window_name= "image"
        # cv2.imshow(window_name, cv2.cvtColor(annotated_image, cv2.COLOR_RGB2BGR))

# Saving data and labels into a dictionary
f = open("data.pickle", "wb")
pickle.dump({"data": data, "labels": labels}, file=f)
f.close()




