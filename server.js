require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");
const querystring = require("querystring");
const { MongoClient } = require("mongodb");

const PORT = process.env.PORT || 3000;
const uri = process.env.MONGODB_URI;

if (!uri) {
    console.error("ERROR: MONGODB_URI is missing from .env");
    process.exit(1);
}

const client = new MongoClient(uri);

// Serve files such as CSS, images, and JavaScript
function serveFile(filePath, res) {
    const extension = path.extname(filePath).toLowerCase();

    const contentTypes = {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "text/javascript",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon"
    };

    fs.readFile(filePath, (error, data) => {
        if (error) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end("File not found");
            return;
        }

        res.writeHead(200, {
            "Content-Type": contentTypes[extension] || "application/octet-stream"
        });

        res.end(data);
    });
}

const server = http.createServer(async (req, res) => {

    // CONTACT FORM
    if (req.method === "POST" && req.url === "/contact") {
        let body = "";

        req.on("data", chunk => {
            body += chunk;

            // Prevent excessively large submissions
            if (body.length > 100000) {
                req.destroy();
            }
        });

        req.on("end", async () => {
            try {
                const parsedData = querystring.parse(body);

                const name = String(parsedData.name || "").trim();
                const email = String(parsedData.email || "").trim();
                const message = String(parsedData.message || "").trim();

                if (!name || !email || !message) {
                    res.writeHead(400, { "Content-Type": "text/plain" });
                    res.end("Please complete all fields.");
                    return;
                }

                const db = client.db("fikat");
                const contacts = db.collection("contact_messages");

                await contacts.insertOne({
                    name,
                    email,
                    message,
                    createdAt: new Date()
                });

                console.log(`Contact message saved from ${name}`);

                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(`
                    <!DOCTYPE html>
                    <html lang="en">
                    <head>
                        <meta charset="UTF-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>Message Received | Fikat Ethiopia</title>
                    </head>
                    <body>
                        <h1>Thank you!</h1>
                        <p>Your message has been received.</p>
                        <a href="/contact_page.html">Return to Fikat</a>
                    </body>
                    </html>
                `);

            } catch (error) {
                console.error("Error saving contact message:", error.message);

                res.writeHead(500, { "Content-Type": "text/plain" });
                res.end("We could not send your message. Please try again later.");
            }
        });

        return;
    }

    // HOME URL
    if (req.method === "GET" && req.url === "/") {
        serveFile(path.join(__dirname, "contact_page.html"), res);
        return;
    }

    // STATIC FILES
    if (req.method === "GET") {
        const requestedPath = decodeURIComponent(req.url.split("?")[0]);
        const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
        const filePath = path.join(__dirname, safePath);

        // Prevent requests from escaping the project folder
        if (!filePath.startsWith(__dirname)) {
            res.writeHead(403, { "Content-Type": "text/plain" });
            res.end("Forbidden");
            return;
        }

        serveFile(filePath, res);
        return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
});

async function startServer() {
    try {
        await client.connect();
        await client.db("admin").command({ ping: 1 });

        console.log("MongoDB connected successfully");

        server.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Could not connect to MongoDB:", error.message);
        process.exit(1);
    }
}

startServer();