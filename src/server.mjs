// Реалізація HTTP сервера відповідно до завдання, описаного у файлі ASSIGNMENT.md

// Імпортуємо необхідні модулі

// Створюємо HTTP сервер

// Обов'язково експортувати створений сервер для тестів
import http from 'http';
import { parse as parseUrl } from 'url';
import { parse as parseQuery } from 'querystring';

const PORT = process.env.PORT || 3000;

function generateHTML(title, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
  </head>
  <body>
    <h1>${title}</h1>
    ${bodyContent}
  </body>
</html>`;
}

function sendResponse(res, statusCode, html) {
  const buffer = Buffer.from(html, 'utf-8');
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': buffer.length,
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(buffer);
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, tag => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[tag]));
}

function handleGet(req, res, pathname) {
  switch (pathname) {
    case '/':
      return sendResponse(res, 200, generateHTML('Home', '<p>Welcome to the Home Page</p>'));
    case '/about':
      return sendResponse(res, 200, generateHTML('About', '<p>Learn more about us</p>'));
    case '/contact':
      return sendResponse(res, 200, generateHTML('Contact', '<p>Get in touch</p>'));
    default:
      return sendResponse(res, 404, generateHTML('404 Not Found', '<p>Page Not Found</p>'));
  }
}

function handlePost(req, res, pathname) {
  if (pathname !== '/submit') {
    return sendResponse(res, 404, generateHTML('404 Not Found', '<p>Page Not Found</p>'));
  }

  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
    if (body.length > 1e6) req.connection.destroy(); // захист від великих запитів
  });

  req.on('end', () => {
    let data;
    try {
      data = parseQuery(body);
    } catch (err) {
      return sendResponse(res, 500, generateHTML('Error 500', '<p>Server Error</p>'));
    }

    const { name, email } = data;

    // Якщо поля відсутні — це серверна помилка
    if (!('name' in data) || !('email' in data)) {
      return sendResponse(res, 500, generateHTML('Error 500', '<p>Server Error</p>'));
    }

    // Якщо поля є, але порожні — це 400
    if (!name?.trim() || !email?.trim()) {
      return sendResponse(res, 400, generateHTML('400 Bad Request', '<p>Invalid form data</p>'));
    }

    try {
      const html = generateHTML(
        'Form Submitted',
        `<p>Name: ${escapeHtml(name)}</p><p>Email: ${escapeHtml(email)}</p>`
      );
      sendResponse(res, 200, html);
    } catch (err) {
      sendResponse(res, 500, generateHTML('Error 500', '<p>Server Error</p>'));
    }
  });
}

const server = http.createServer((req, res) => {
  try {
    const { pathname } = parseUrl(req.url, true);

    if (req.method === 'GET') {
      handleGet(req, res, pathname);
    } else if (req.method === 'POST') {
      handlePost(req, res, pathname);
    } else {
      sendResponse(res, 405, generateHTML('405 Method Not Allowed', '<p>Unsupported method</p>'));
    }
  } catch (err) {
    sendResponse(res, 500, generateHTML('Error 500', '<p>Server Error</p>'));
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Сервер запущено на порту ${PORT}`);
});

export { server };
