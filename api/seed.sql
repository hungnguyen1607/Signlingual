-- signLingo Seed Data
-- run this after schema.sql to populate initial data

USE signlingo;

-- insert lessons
INSERT INTO lessons (lesson_key, title, description, difficulty, order_index) VALUES
('1', 'Alphabet A-M', 'Learn the first half of the ASL alphabet', 'easy', 1),
('3', 'Alphabet N-Z', 'Learn the second half of the ASL alphabet', 'easy', 2),
('2', 'Spell CONUHACK', 'Practice spelling CONUHACK in sign language', 'medium', 3);

-- insert signs for Lesson 1 (Alphabet A-M)
INSERT INTO signs (lesson_id, sign_key, keyword, hint, order_index) VALUES
(1, 'a', 'A', 'Make a fist with thumb on the side', 1),
(1, 'b', 'B', 'Flat hand with thumb tucked', 2),
(1, 'c', 'C', 'Curved hand like holding a ball', 3),
(1, 'd', 'D', 'Index up, others touch thumb', 4),
(1, 'e', 'E', 'Fingers curled, thumb tucked', 5),
(1, 'f', 'F', 'Index and thumb form circle, others up', 6),
(1, 'g', 'G', 'Index and thumb point sideways', 7),
(1, 'h', 'H', 'Index and middle fingers point sideways', 8),
(1, 'i', 'I', 'Pinky up, rest in fist', 9),
(1, 'j', 'J', 'Pinky up and draw a J', 10),
(1, 'k', 'K', 'Index and middle up in V, thumb between', 11),
(1, 'l', 'L', 'L shape with index and thumb', 12),
(1, 'm', 'M', 'Three fingers over thumb', 13);

-- insert signs for Lesson 3 (Alphabet N-Z)
INSERT INTO signs (lesson_id, sign_key, keyword, hint, order_index) VALUES
(3, 'n', 'N', 'Two fingers over thumb', 1),
(3, 'o', 'O', 'Fingers and thumb form O shape', 2),
(3, 'p', 'P', 'Like K but pointing down', 3),
(3, 'q', 'Q', 'Like G but pointing down', 4),
(3, 'r', 'R', 'Cross index and middle fingers', 5),
(3, 's', 'S', 'Fist with thumb over fingers', 6),
(3, 't', 'T', 'Thumb between index and middle', 7),
(3, 'u', 'U', 'Index and middle up together', 8),
(3, 'v', 'V', 'Index and middle up in V shape', 9),
(3, 'w', 'W', 'Three fingers up (index, middle, ring)', 10),
(3, 'x', 'X', 'Index finger bent like hook', 11),
(3, 'y', 'Y', 'Thumb and pinky out, others closed', 12),
(3, 'z', 'Z', 'Draw Z in air with index finger', 13);

-- insert signs for Lesson 2 (Spell CONUHACK)
INSERT INTO signs (lesson_id, sign_key, keyword, hint, order_index) VALUES
(2, 'c1', 'C', 'Curved hand like holding a ball', 1),
(2, 'o', 'O', 'Fingers and thumb form O', 2),
(2, 'n', 'N', 'Two fingers over thumb', 3),
(2, 'u', 'U', 'Index and middle up together', 4),
(2, 'h2', 'H', 'Index and middle fingers point sideways', 5),
(2, 'a2', 'A', 'Make a fist with thumb on the side', 6),
(2, 'c2', 'C', 'Curved hand like holding a ball', 7),
(2, 'k2', 'K', 'Index and middle up in V, thumb between', 8);
