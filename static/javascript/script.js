const noteTypes = [
            { 
                name: 'quarter', 
                subdivisions: 1, 
                // A single quarter note
                svg: `<svg viewBox="0 0 100 100"><ellipse cx="40" cy="70" rx="15" ry="10" transform="rotate(-20 40 70)"/><path d="M 52 70 L 52 20" stroke="currentColor" stroke-width="4" fill="none"/></svg>`
            },
            { 
                name: 'eighth', 
                subdivisions: 2, 
                // Two joined eighth notes
                svg: `<svg viewBox="0 0 100 100"><ellipse cx="30" cy="75" rx="12" ry="8" transform="rotate(-20 30 75)"/><ellipse cx="70" cy="70" rx="12" ry="8" transform="rotate(-20 70 70)"/><path d="M 40 75 L 40 30 L 80 25 L 80 70" stroke="currentColor" stroke-width="4" fill="none"/><path d="M 40 30 L 80 25 L 80 40 L 40 45 Z" fill="currentColor"/></svg>`
            },
            { 
                name: 'triplet', 
                subdivisions: 3, 
                // Three joined eighth notes with a '3' above
                svg: `<svg viewBox="0 0 100 100"><text x="50" y="20" font-size="16" font-family="sans-serif" text-anchor="middle" font-weight="bold">3</text><ellipse cx="20" cy="80" rx="10" ry="7" transform="rotate(-20 20 80)"/><ellipse cx="50" cy="75" rx="10" ry="7" transform="rotate(-20 50 75)"/><ellipse cx="80" cy="70" rx="10" ry="7" transform="rotate(-20 80 70)"/><path d="M 28 80 L 28 40 L 88 30 L 88 70 M 58 75 L 58 35" stroke="currentColor" stroke-width="4" fill="none"/><path d="M 28 40 L 88 30 L 88 40 L 28 50 Z" fill="currentColor"/></svg>`
            },
            { 
                name: 'sixteenth', 
                subdivisions: 4, 
                // Four joined sixteenth notes (double beam)
                svg: `<svg viewBox="0 0 100 100"><ellipse cx="15" cy="85" rx="8" ry="6" transform="rotate(-20 15 85)"/><ellipse cx="40" cy="80" rx="8" ry="6" transform="rotate(-20 40 80)"/><ellipse cx="65" cy="75" rx="8" ry="6" transform="rotate(-20 65 75)"/><ellipse cx="90" cy="70" rx="8" ry="6" transform="rotate(-20 90 70)"/><path d="M 21 85 L 21 45 L 96 35 L 96 70 M 46 80 L 46 42 M 71 75 L 71 38" stroke="currentColor" stroke-width="3" fill="none"/><path d="M 21 45 L 96 35 L 96 42 L 21 52 Z" fill="currentColor"/><path d="M 21 56 L 96 46 L 96 53 L 21 63 Z" fill="currentColor"/></svg>`
            }
        ];

        // --- 2. STATE VARIABLES ---
        let currentPattern = []; // Array of 16 objects representing our grid
        let isPlaying = false;
        let tempo = 120;
        
        // Audio & Timing variables
        let audioContext;
        let nextNoteTime = 0.0; // When the next note is due
        let currentBeatInGrid = 0; // Which of the 16 cells we are on
        let lookahead = 25; // How frequently to call scheduling function (in milliseconds)
        let scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)
        let timerID;
        let notesInQueue = []; // Queue for visual syncing

        // DOM Elements
        const gridContainer = document.getElementById('grid');
        const generateBtn = document.getElementById('generate-btn');
        const startBtn = document.getElementById('start-btn');
        const tempoSlider = document.getElementById('tempo-slider');
        const tempoValue = document.getElementById('tempo-value');

        // --- 3. UI GENERATION ---
        
        // Randomly populate the 16-step pattern
        function generatePattern() {
            currentPattern = [];
            gridContainer.innerHTML = ''; // Clear existing grid
            
            for (let i = 0; i < 16; i++) {
                // Pick a random note type (0 to 3)
                const randomIndex = Math.floor(Math.random() * noteTypes.length);
                const selectedNote = noteTypes[randomIndex];
                currentPattern.push(selectedNote);

                // Create DOM element for the cell
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.id = `cell-${i}`;
                cell.innerHTML = selectedNote.svg;
                gridContainer.appendChild(cell);
            }
        }

        // Handle tempo changes
        tempoSlider.addEventListener('input', (e) => {
            tempo = e.target.value;
            tempoValue.textContent = `${tempo} BPM`;
        });

        generateBtn.addEventListener('click', generatePattern);

        // --- 4. WEB AUDIO API SEQUENCER ---
        
        // Simple synthetic drum sound
        function playSound(time, isMainBeat) {
            if (!audioContext) return;
            
            const osc = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            osc.connect(gainNode);
            gainNode.connect(audioContext.destination);

            // Pitch: Higher pitch for the start of the cell, lower for subdivisions
            osc.frequency.value = isMainBeat ? 440 : 220;
            
            // Envelope (short percussive snap)
            gainNode.gain.setValueAtTime(1, time);
            gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

            osc.start(time);
            osc.stop(time + 0.1);
        }

        // Schedule notes in advance
        function scheduleNote(beatNumber, time, subdivisions) {
            // Push the main beat to the UI queue for visual syncing
            notesInQueue.push({ note: beatNumber, time: time });

            // Calculate the duration of one subdivision
            const secondsPerBeat = 60.0 / tempo;
            const stepDuration = secondsPerBeat / subdivisions;

            // Schedule the audio for all subdivisions within this cell
            for (let i = 0; i < subdivisions; i++) {
                const isMainBeat = (i === 0);
                playSound(time + (i * stepDuration), isMainBeat);
            }
        }

        function nextNote() {
            // Advance current note and time by a 1/4 note (one full grid cell)
            const secondsPerBeat = 60.0 / tempo;
            nextNoteTime += secondsPerBeat;
            
            currentBeatInGrid++;
            if (currentBeatInGrid === 16) {
                currentBeatInGrid = 0; // Loop back to the start
            }
        }

        function scheduler() {
            // While there are notes that will need to play before the next interval,
            // schedule them and advance the pointer.
            while (nextNoteTime < audioContext.currentTime + scheduleAheadTime) {
                const cellData = currentPattern[currentBeatInGrid];
                scheduleNote(currentBeatInGrid, nextNoteTime, cellData.subdivisions);
                nextNote();
            }
            timerID = window.setTimeout(scheduler, lookahead);
        }

        // --- 5. VISUAL SYNCING ---
        function draw() {
            if (!isPlaying) return;

            let drawNote = lastNoteDrawn;
            const currentTime = audioContext.currentTime;

            // Find the active note in the queue
            while (notesInQueue.length && notesInQueue[0].time < currentTime) {
                drawNote = notesInQueue[0].note;
                notesInQueue.splice(0, 1); // Remove from queue
            }

            // If the note changed, update the UI highlighting
            if (lastNoteDrawn !== drawNote) {
                // Remove highlight from previous cell
                const prevCell = document.getElementById(`cell-${lastNoteDrawn}`);
                if (prevCell) prevCell.classList.remove('highlight');

                // Add highlight to new cell
                const currentCell = document.getElementById(`cell-${drawNote}`);
                if (currentCell) currentCell.classList.add('highlight');

                lastNoteDrawn = drawNote;
            }

            // Call this recursively right before the next repaint
            requestAnimationFrame(draw);
        }
        let lastNoteDrawn = -1;

        // --- 6. START / STOP LOGIC ---
        startBtn.addEventListener('click', () => {
            if (isPlaying) {
                // Stop playing
                window.clearTimeout(timerID);
                isPlaying = false;
                startBtn.textContent = "Start";
                startBtn.classList.remove('playing');
                
                // Clear all highlights
                document.querySelectorAll('.grid-cell').forEach(cell => cell.classList.remove('highlight'));
            } else {
                // Start playing
                if (!audioContext) {
                    // Initialize audio context on first user interaction (browser policy)
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                }
                
                if (audioContext.state === 'suspended') {
                    audioContext.resume();
                }

                isPlaying = true;
                startBtn.textContent = "Stop";
                startBtn.classList.add('playing');
                
                // Reset timing and pointers
                notesInQueue = [];
                currentBeatInGrid = 0;
                lastNoteDrawn = -1;
                nextNoteTime = audioContext.currentTime + 0.05;
                
                // Kick off the scheduling and drawing loops
                scheduler();
                requestAnimationFrame(draw);
            }
        });

        // Initialize grid on load
        generatePattern();