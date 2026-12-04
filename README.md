# StockFlow — Smart Inventory & Order Management

StockFlow is a responsive inventory and order management dashboard for a fictional e-commerce store. It is built with **HTML5, CSS3, and Vanilla JavaScript (ES modules)**.

The application runs in the browser and uses **LocalStorage** to save data. It does not require a backend, database, frontend framework, or build process.

## Features

- **Dashboard:** View product totals, active orders, completed-order revenue, low-stock alerts, revenue trends, stock health, recent orders, and top-selling products.
- **Product management:** Add, edit, and delete products; validate unique SKUs; search and filter products; sort by name, price, or stock.
- **Inventory management:** View stock levels and thresholds; identify in-stock, low-stock, and out-of-stock products; adjust quantities; and prevent stock from becoming negative.
- **Order management:** Create orders with multiple products; validate and deduct stock; search and filter orders; update order statuses; and cancel eligible orders with stock restoration.
- **Activity log:** Review product, inventory, and order activities with timestamps.
- **CSV export:** Export supported reports and activity data.
- **Dark mode:** Switch between light and dark themes.
- **Responsive layout:** Use the dashboard on desktop, tablet, and mobile screens.
- **User feedback:** See success/error notifications, empty states, and confirmation prompts for destructive actions.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript (ES6+ and ES modules)
- Browser LocalStorage

## Requirements

- A modern browser with JavaScript enabled.
- Visual Studio Code.
- The **Live Server** extension for Visual Studio Code.

Python is an optional alternative for serving the project locally; it is not required when using Live Server.

## Run locally

1. Clone the repository:

   ```bash
   git clone https://github.com/sakibulamin/StockFlow.git
   ```

2. Open the project folder in Visual Studio Code:

   ```bash
   cd StockFlow
   code .
   ```

3. Install the **Live Server** extension by Ritwick Dey if it is not already installed.
4. In VS Code Explorer, right-click `index.html`.
5. Select **Open with Live Server**.
6. The application will open in your default browser.

> **Important:** Do not open `index.html` directly using a `file://` URL. The JavaScript files use ES modules, so the application should be served over HTTP using Live Server or another local static server.


## Demo data and LocalStorage

On the first visit, StockFlow loads fictional demo products, orders, and activity records. Application changes are saved in the browser's LocalStorage under:

```text
stockflow_data_v1
```

Refreshing the page keeps the saved data in the same browser and origin.

To reset the demo data:

1. Open your browser's Developer Tools.
2. Go to **Application** (Chrome) or **Storage** (Firefox).
3. Open **Local Storage** and select the StockFlow website origin.
4. Delete the `stockflow_data_v1` entry.
5. Refresh the page.

The dark-mode preference is stored separately under `stockflow_theme`.

**Note:** LocalStorage is browser- and device-specific. Data does not sync between different browsers, devices, or users. The seeded names and email addresses are fictional demo data.

## Business rules

- Order creation validates all requested products and quantities before changing stock.
- If any order item is invalid or has insufficient stock, the order is not created and stock is not deducted.
- Creating an order records product details and unit prices, then deducts the ordered quantities from inventory.
- Cancelling an eligible Pending or Processing order restores its stock only once.
- Completed orders cannot be cancelled or moved back to Pending or Processing.
- Cancelled orders cannot be changed to another status.
- Stock quantities and adjustments must be whole numbers, and stock cannot become negative.
- Product SKUs must be unique (case-insensitive).
- Product prices must be positive; stock quantities and thresholds must be non-negative integers.
- Revenue is calculated from completed orders only.

## Project structure

```text
StockFlow/
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── domain.js
│   ├── seed.js
│   └── storage.js
├── .gitignore
├── AI_USAGE.md
├── index.html
├── package.json
└── README.md
```

## Deployment

StockFlow is a static website and does not require a build command.

It can be deployed using Vercel, Netlify, Cloudflare Pages, or GitHub Pages. For Vercel, import this GitHub repository and use these settings:

- **Framework Preset:** Other
- **Build Command:** Leave empty
- **Output Directory:** `.`
- **Install Command:** Leave empty

**Live Demo:** Add your verified deployment URL here after confirming that the website opens successfully.

## Repository

[GitHub Repository — sakibulamin/StockFlow](https://github.com/sakibulamin/StockFlow)

## AI usage

See [AI_USAGE.md](./AI_USAGE.md) for information about AI assistance used during the project.

## License

This project was created for a technical assessment and demonstration purposes.
