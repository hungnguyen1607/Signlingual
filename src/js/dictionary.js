// dictionary data - all available signs
const SIGNS_DATA = [
  { letter: 'A', hint: 'Make a fist with thumb beside index finger', available: true },
  { letter: 'B', hint: 'Flat hand with fingers together, thumb across palm', available: true },
  { letter: 'C', hint: 'Curved hand forming the shape of C', available: true },
  { letter: 'D', hint: 'Index finger up, other fingers touch thumb', available: true },
  { letter: 'E', hint: 'Fingers curled over thumb', available: true },
  { letter: 'F', hint: 'Index and thumb form circle, other fingers up', available: true },
  { letter: 'G', hint: 'Index finger and thumb parallel, pointing sideways', available: true },
  { letter: 'H', hint: 'Index and middle finger extended sideways', available: true },
  { letter: 'I', hint: 'Pinky finger extended up', available: true },
  { letter: 'J', hint: 'Pinky up and draw a J shape', available: false },
  { letter: 'K', hint: 'Index and middle finger up in V, thumb between them', available: true },
  { letter: 'L', hint: 'Index finger and thumb form L shape', available: true },
  { letter: 'M', hint: 'Three fingers over thumb', available: true },
  { letter: 'N', hint: 'Two fingers over thumb', available: true },
  { letter: 'O', hint: 'Fingers form O shape touching thumb', available: true },
  { letter: 'P', hint: 'Like K but pointing down', available: true },
  { letter: 'Q', hint: 'Like G but pointing down', available: true },
  { letter: 'R', hint: 'Index and middle finger crossed', available: true },
  { letter: 'S', hint: 'Fist with thumb over fingers', available: true },
  { letter: 'T', hint: 'Thumb between index and middle finger', available: true },
  { letter: 'U', hint: 'Index and middle finger up together', available: true },
  { letter: 'V', hint: 'Index and middle finger spread in V', available: true },
  { letter: 'W', hint: 'Three fingers up spread apart', available: true },
  { letter: 'X', hint: 'Index finger bent like a hook', available: true },
  { letter: 'Y', hint: 'Thumb and pinky extended', available: true },
  { letter: 'Z', hint: 'Index finger draws Z in air', available: false },
];

// get image path for a letter
function getImagePath(letter) {
  return `/assets/images/${letter.toLowerCase()}.png`;
}

// dom elements
let alphabetGrid, signPreview;
let previewImage, previewLetter, previewHint;

document.addEventListener('DOMContentLoaded', () => {
  // get dom elements
  alphabetGrid = document.getElementById('alphabet-grid');
  signPreview = document.getElementById('sign-preview');
  previewImage = document.getElementById('preview-image');
  previewLetter = document.getElementById('preview-letter');
  previewHint = document.getElementById('preview-hint');

  // initialize
  renderAlphabetGrid();
});

// render alphabet grid
function renderAlphabetGrid() {
  alphabetGrid.innerHTML = '';

  SIGNS_DATA.forEach(sign => {
    const btn = document.createElement('button');
    btn.className = `letter-btn ${!sign.available ? 'unavailable' : ''}`;
    btn.textContent = sign.letter;
    btn.dataset.letter = sign.letter;

    if (sign.available) {
      // hover events for preview
      btn.addEventListener('mouseenter', (e) => showPreview(sign, e));
      btn.addEventListener('mousemove', (e) => movePreview(e));
      btn.addEventListener('mouseleave', hidePreview);

      // click to go to lesson
      btn.addEventListener('click', () => {
        window.location.href = `lesson.html?sign=${sign.letter}`;
      });
    }

    alphabetGrid.appendChild(btn);
  });
}

// show preview popup
function showPreview(sign, event) {
  previewImage.src = getImagePath(sign.letter);
  previewLetter.textContent = sign.letter;
  previewHint.textContent = sign.hint;

  signPreview.classList.add('visible');
  movePreview(event);
}

// move preview to follow cursor
function movePreview(event) {
  const x = event.clientX + 20;
  const y = event.clientY + 20;

  // keep preview within viewport
  const rect = signPreview.getBoundingClientRect();
  const maxX = window.innerWidth - rect.width - 20;
  const maxY = window.innerHeight - rect.height - 20;

  signPreview.style.left = `${Math.min(x, maxX)}px`;
  signPreview.style.top = `${Math.min(y, maxY)}px`;
}

// hide preview popup
function hidePreview() {
  signPreview.classList.remove('visible');
}
