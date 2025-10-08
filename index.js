import express from "express";
import bodyParser from "body-parser";
import fs from "fs-extra";
import cors from "cors";
import https from "https";

let privateKey = fs.readFileSync( '/home/webmaster/ssl_2025/private.key' );
let certificate = fs.readFileSync( '/home/webmaster/ssl_2025/hosdenar_gov_co.crt' );

const app = express();
const PORT = 3025;
const DATA_FILE = "./data.json";

app.use(cors());
app.use(bodyParser.json());

// --- Función para leer y escribir el archivo JSON ---
async function readData() {
  const data = await fs.readJSON(DATA_FILE);
  return data;
}

async function writeData(data) {
  await fs.writeJSON(DATA_FILE, data, { spaces: 2 });
}

// --- LOGIN SIMPLE ---
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const data = await readData();
  const user = data.users.find(
    (u) => u.username === username && u.password === password
  );

  if (user) {
    res.json({ success: true, message: "Login exitoso", user: user });
  } else {
    res.status(401).json({ success: false, message: "Usuario o contraseña incorrectos" });
  }
});

// --- CRUD DE PRODUCTOS ---
// Listar productos
app.get("/services", async (req, res) => {
  const data = await readData();
  res.json(data.services);
});

// Obtener un producto por su ID
app.get("/services/:id", async (req, res) => {
  const { id } = req.params;
  const data = await readData();

  const service = data.services.find(p => p.id === parseInt(id));

  if (!service) {
    return res.status(404).json({ message: "Servicio no encontrado" });
  }

  res.json(service);
});

// Crear producto
app.post("/services", async (req, res) => {
  const { name, price, image, prop, description } = req.body;
  const data = await readData();

  const newService = {
    id: data.services.length ? data.services[data.services.length - 1].id + 1 : 1,
    name,
    price,
    image,
    prop,
    description
  };

  data.services.push(newService);
  await writeData(data);

  res.status(201).json(newService);
});

// Actualizar producto
app.put("/services/:id", async (req, res) => {
  const { id } = req.params;
  const { name, price } = req.body;
  const data = await readData();

  const index = data.services.findIndex(p => p.id === parseInt(id));
  if (index === -1) {
    return res.status(404).json({ message: "Servicio no encontrado" });
  }

  data.services[index] = { ...data.services[index], name, price };
  await writeData(data);

  res.json(data.services[index]);
});

// Eliminar producto
app.delete("/services/:id", async (req, res) => {
  const { id } = req.params;
  const data = await readData();

  const index = data.services.findIndex(p => p.id === parseInt(id));
  if (index === -1) {
    return res.status(404).json({ message: "Servicio no encontrado" });
  }

  const deleted = data.services.splice(index, 1)[0];
  await writeData(data);

  res.json(deleted);
});

// --- CRUD DE USUARIOS ---

// Listar todos los usuarios
app.get("/users", async (req, res) => {
  const data = await readData();
  res.json(data.users);
});

// Obtener un usuario por ID
app.get("/users/:id", async (req, res) => {
  const { id } = req.params;
  const data = await readData();

  const user = data.users.find(u => u.id === parseInt(id));
  if (!user) {
    return res.status(404).json({ message: "Usuario no encontrado" });
  }

  res.json(user);
});

// Crear un nuevo usuario
app.post("/users", async (req, res) => {
  const { username, password, name, image, rol } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Faltan campos obligatorios" });
  }

  const data = await readData();

  // Validar que el username no esté repetido
  const exists = data.users.find(u => u.username === username);
  if (exists) {
    return res.status(400).json({ message: "El nombre de usuario ya existe" });
  }

  const newUser = {
    id: data.users.length ? data.users[data.users.length - 1].id + 1 : 1,
    username,
    password,
    name,
    image,
    rol
  };

  data.users.push(newUser);
  await writeData(data);

  res.status(201).json(newUser);
});

// Actualizar un usuario
app.put("/users/:id", async (req, res) => {
  const { id } = req.params;
  const { username, password } = req.body;
  const data = await readData();

  const index = data.users.findIndex(u => u.id === parseInt(id));
  if (index === -1) {
    return res.status(404).json({ message: "Usuario no encontrado" });
  }

  // Evitar duplicar usernames si se cambia
  if (username && data.users.some(u => u.username === username && u.id !== parseInt(id))) {
    return res.status(400).json({ message: "El nombre de usuario ya está en uso" });
  }

  data.users[index] = { ...data.users[index], username, password };
  await writeData(data);

  res.json(data.users[index]);
});

// Eliminar un usuario
app.delete("/users/:id", async (req, res) => {
  const { id } = req.params;
  const data = await readData();

  const index = data.users.findIndex(u => u.id === parseInt(id));
  if (index === -1) {
    return res.status(404).json({ message: "Usuario no encontrado" });
  }

  const deleted = data.users.splice(index, 1)[0];
  await writeData(data);

  res.json(deleted);
});

https.createServer({
    key: privateKey,
    cert: certificate
}, app).listen(PORT, () => {
    console.log(`App iniciada, esuchando por el puerto ${PORT}`);
});

// --- Servidor ---
// app.listen(PORT, () => {
//   console.log(`Servidor corriendo en http://localhost:${PORT}`);
// });