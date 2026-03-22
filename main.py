from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from random import randint

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), "static")
templates = Jinja2Templates(directory="templates")


class Sequencer:
    
    """
        Class that makes an object with the pattern that will be generated.
    """
    
    def __init__(self):
        self.pattern = []
        self.pattern_size = 16
        
    def generate_pattern(self):
        """
            Generates a new array with random numbers between 1 and 4.\n
            It modifies the instance pattern attribute with the new array and clears the previous one.\n
            The size of the pattern will be defined by the pattern_size.
        """
        
        self.pattern.clear()
        for _ in range(self.pattern_size):
            self.pattern.append(randint(1, 4))
            

sequencer = Sequencer()


@app.get(path="/", response_class=HTMLResponse)
async def homes(request: Request):
    sequencer.generate_pattern()
    return templates.TemplateResponse(name="index.html", context={"request": request, "pattern": sequencer.pattern})


@app.post(path="/generate-pattern", response_class=HTMLResponse)
async def generate_pattern(request: Request):
    sequencer.generate_pattern()
    return templates.TemplateResponse(name="beat_pattern.html", context={"request": request, "pattern": sequencer.pattern})