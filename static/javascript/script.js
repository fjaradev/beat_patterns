const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let cowbellBuffer;

async function loadAudio() {
    const response = await fetch('/static/cowbell.wav');
    const arrayBuffer = await response.arrayBuffer();
    
    cowbellBuffer = await audioCtx.decodeAudioData(arrayBuffer);
}

function playSound(time) {
    if (!cowbellBuffer) return; // Don't play if it hasn't loaded yet!
    
    // You have to create a new source node every single time you play a sound
    const source = audioCtx.createBufferSource(); 
    source.buffer = cowbellBuffer;
    source.connect(audioCtx.destination); // Connect to the speakers
    
    // Start playing at the specific hardware time provided
    source.start(time); 
}

let isPlaying = false;
let currentStep = 0; // Which of the 16 beats we are on
let nextNoteTime = 0.0; // When the next note should play

function scheduler() {
    // Look ahead 0.1 seconds. If the next note falls in this window, schedule it!
    while (nextNoteTime < audioCtx.currentTime + 0.1) {
        scheduleNote(currentStep, nextNoteTime);
        advanceNote(); // Move to the next step and calculate its time
    }
    
    // Call the scheduler again in a few milliseconds
    if (isPlaying) {
        setTimeout(scheduler, 25.0); 
    }
}

let tempo = 120; // Default BPM

function advanceNote() {
    // 60 seconds divided by BPM = length of one quarter note
    const secondsPerBeat = 60.0 / tempo;
    
    // Add that time to our tracker to know when the NEXT step starts
    nextNoteTime += secondsPerBeat;
    
    // Move to the next cell in the grid (looping back to 0 after 15)
    currentStep = (currentStep + 1) % 16; 
}

function scheduleNote(stepNumber, time) {
    const cell = document.getElementById(`cell-${stepNumber}`);
    if (!cell) return; 
    // 1. How many notes are in this beat? (1, 2, 3, or 4)
    const subdivisionCount = parseInt(cell.dataset.subdivision);
    
    // 2. Calculate the time gap between each subdivision
    const secondsPerBeat = 60.0 / tempo;
    const intervalGap = secondsPerBeat / subdivisionCount;

    // 3. Loop through and schedule each micro-beat!
    for (let i = 0; i < subdivisionCount; i++) {
        // Calculate the exact time this specific micro-beat should play
        const microNoteTime = time + (i * intervalGap);
        
        // Play the audio
        playSound(microNoteTime);

        // Sync the visual flash to match the micro-beat
        const delayBeforeVisual = (microNoteTime - audioCtx.currentTime) * 1000;
        
        setTimeout(() => {
            cell.classList.add('active-beat');
            // Remove the flash class fast enough so it can flash again 
            // on the next subdivision (e.g., 50ms)
            setTimeout(() => cell.classList.remove('active-beat'), 50); 
        }, delayBeforeVisual);
    }
}

document.getElementById('bpm-slider').addEventListener('input', (e) => {
    tempo = parseInt(e.target.value);
    document.getElementById('tempo-value').innerText = `${tempo} BPM`;
});

const startBtn = document.getElementById('start-btn');

startBtn.addEventListener('click', async () => {
    if (!cowbellBuffer) {
        await loadAudio();
    }
    
    // 2. Wake up the audio context
    if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
    }
    
    // 3. Toggle play state and start the engine
    isPlaying = !isPlaying;
    
    if (isPlaying) {
        startBtn.innerText = "Stop";
        nextNoteTime = audioCtx.currentTime + 0.05; // Start playing almost immediately
        scheduler(); 
    } else {
        startBtn.innerText = "Start";
    }
});

document.body.addEventListener('htmx:afterSwap', function(evt) {
    // If the grid was just swapped, reset the sequence to the beginning
    if (evt.detail.target.id === 'grid' || evt.detail.target.classList.contains('grid-container')) {
        currentStep = 0;
        console.log("New pattern generated, sequencer reset to beat 1.");
    }
});