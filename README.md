# Vendly

A responsive vending-machine demonstration for the AI Programming final assignment.

## Run

Open `index.html` directly, or serve the folder locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Included behavior

- Clickable $0.10, $0.20, $0.50, $1.00, and $2.00 coins
- Cumulative balance tracking
- Five fixed products with live inventory
- Out-of-stock check before balance validation
- Exact insufficient-balance shortfall
- Dispensing, stock decrement, and change calculation
- Collection tray with explicit choices to collect change or keep it as balance
- Full cancellation refund
- Activity history and a reset control for repeated demonstrations
