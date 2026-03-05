# exports one image per letter to public/assets/images/{letter}.png for lesson demos
# run: python src/Recognition/SignLanguage/export_lesson_images.py

import os
import glob
import cv2

# same mapping as websocket_server.py (model class index -> letter)
LABELS = {
    0: 'Space', 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'F', 7: 'G',
    8: 'H', 9: 'I', 10: 'K', 11: 'L', 12: 'M', 13: 'N', 14: 'O', 15: 'P',
    16: 'Q', 17: 'R', 18: 'S', 19: 'T', 20: 'U', 21: 'V', 22: 'W', 23: 'X',
    24: 'Y', 25: 'Z'
}

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(SCRIPT_DIR, 'data')
# project root: SignLanguage -> Recognition -> src -> project root
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(SCRIPT_DIR)))
OUT_DIR = os.path.join(PROJECT_ROOT, 'public', 'assets', 'images')


def main():
    if not os.path.isdir(DATA_DIR):
        print(f"Data folder not found: {DATA_DIR}")
        print("Run creating_images.py first to capture training data.")
        return

    os.makedirs(OUT_DIR, exist_ok=True)

    exported = 0
    for class_idx, letter in LABELS.items():
        if letter == 'Space':
            continue
        class_dir = os.path.join(DATA_DIR, str(class_idx))
        if not os.path.isdir(class_dir):
            print(f"  Skip {letter}: no folder {class_dir}")
            continue
        # use first image in the folder
        jpegs = sorted(glob.glob(os.path.join(class_dir, '*.jpg')))
        if not jpegs:
            print(f"  Skip {letter}: no .jpg in {class_dir}")
            continue
        src = jpegs[0]
        dest = os.path.join(OUT_DIR, f"{letter.lower()}.png")
        img = cv2.imread(src)
        if img is not None:
            cv2.imwrite(dest, img)
            print(f"  {letter}: {os.path.basename(src)} -> {os.path.basename(dest)}")
        exported += 1

    print(f"\nExported {exported} images to {OUT_DIR}")
    print("The lesson page will use these at /assets/images/<letter>.png")


if __name__ == "__main__":
    main()
