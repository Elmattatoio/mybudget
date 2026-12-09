# MyBudget

A personal finance app that runs in your browser. Track income and expenses across
accounts (Cash and two bank accounts), set monthly budgets, add your own categories,
and follow your balance and trends in charts.

Your data is stored **only in your browser on your computer**. Nothing is sent anywhere.
Use **Backup → Export backup** regularly to keep a copy.

## Requirements

- Windows, macOS or Linux
- [Node.js LTS](https://nodejs.org/) (version 20 or newer)

## Start the app

**Windows:** double-click `Avvia MyBudget.bat`. The first time it installs the dependencies
(this takes about a minute). Your browser opens at http://localhost:5173.
Close the black window to stop the app.

**macOS / Linux (or manual start):** open a terminal in this folder and run:

```
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

## Main features

- **Movements:** income, expenses and transfers between accounts (transfers don't count as income or expense). Edit or delete any movement.
- **Budget:** monthly limits per category, with progress bars.
- **Charts:** expenses by category (pie), income vs expenses over time, and a liquidity trend
  compared with previous months or years.
- **Backup:** export your data to a file and import it on another computer or browser.

## Tests

```
npm test
```
