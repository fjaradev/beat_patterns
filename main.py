from fastapi import FastAPI, Request, Form
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from typing import List, Annotated
from random import choice, choices

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), "static")
templates = Jinja2Templates(directory="templates")


class Sequencer:
    
    """
        Class that makes an object with the pattern that will be generated.
    """
    
    def __init__(self):
        self.pattern: List[int] = []
        self.pattern_num_bars: int = 4
        self.active_subdivisions: List[int] = [1, 2, 3, 4]
        
    def generate_pattern(self):
        """
            Generates a new array with random numbers between 1 and 4.\n
            It modifies the instance pattern attribute with the new array and clears the previous one.\n
            The size of the pattern will be defined by the pattern_num_bars.
        """
        
        self.pattern.clear()
        for _ in range(4 * self.pattern_num_bars):
            self.pattern.append(choice(self.active_subdivisions))
            

sequencer = Sequencer()


@app.get(path="/", response_class=HTMLResponse)
async def homes(request: Request):
    sequencer.generate_pattern()
    return templates.TemplateResponse(name="index.html", context={"request": request, "pattern": sequencer.pattern})

@app.post(path="/generate-pattern", response_class=HTMLResponse)
async def generate_pattern(request: Request):
    sequencer.generate_pattern()
    return templates.TemplateResponse(name="beat_pattern.html", context={"request": request, "pattern": sequencer.pattern})

@app.get(path="/app-set-up", response_class=HTMLResponse)
async def app_set_up(request: Request):
    return templates.TemplateResponse(name="app-setup.html", context={"request": request, "title": "Set-up"})

@app.post(path="/confirm-selection")
async def confirm_selection(selected_ids: Annotated[List[int], Form(min_length=1)]):
    sequencer.active_subdivisions = selected_ids
    return RedirectResponse(url="/", status_code=303)
    