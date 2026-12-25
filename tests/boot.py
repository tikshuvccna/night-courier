"""How long the built game takes from opening to the first menu."""
import time
from kit import page
with page() as g: print('boot ms', g.evaluate("Math.round(__boot)"), g.evaluate("JSON.stringify(performance.getEntriesByType('measure').map(m=>[m.name,Math.round(m.duration)]))"))
