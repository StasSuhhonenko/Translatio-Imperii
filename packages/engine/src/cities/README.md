# cities

City systems (M3): founding, population growth, production queue, and **yields computed at read time**
from worked tiles + the current civ's traits — never cached into state. Read-time yields are exactly
what makes civ-switching (M5) re-price everything automatically when `civId` changes.
