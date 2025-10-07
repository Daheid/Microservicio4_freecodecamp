const express = require("express")
const app = express()
const cors = require("cors")
require("dotenv").config()

app.use(cors())
app.use(express.static("public"))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/views/index.html")
})

// Base de datos en memoria
let users = []
let exercises = []

// Generar ID único
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 2. POST /api/users - Crear nuevo usuario
app.post("/api/users", (req, res) => {
  const { username } = req.body

  if (!username) {
    return res.status(400).json({ error: "Username is required" })
  }

  // Verificar si el usuario ya existe
  const existingUser = users.find((user) => user.username === username)
  if (existingUser) {
    return res.json({
      username: existingUser.username,
      _id: existingUser._id,
    })
  }

  const newUser = {
    username: username,
    _id: generateId(),
  }

  users.push(newUser)

  // 3. Respuesta con username y _id (estructura de Usuario)
  res.json({
    username: newUser.username,
    _id: newUser._id,
  })
})

// 4. GET /api/users - Obtener lista de todos los usuarios
app.get("/api/users", (req, res) => {
  // 5. Devuelve un array
  // 6. Cada elemento tiene username y _id (estructura de Usuario)
  const userList = users.map((user) => ({
    username: user.username,
    _id: user._id,
  }))
  res.json(userList)
})

// 7. POST /api/users/:_id/exercises - Agregar ejercicio
app.post("/api/users/:_id/exercises", (req, res) => {
  const { _id } = req.params
  let { description, duration, date } = req.body

  // Buscar usuario
  const user = users.find((u) => u._id === _id)
  if (!user) {
    return res.status(404).json({ error: "User not found" })
  }

  // Validaciones
  if (!description) {
    return res.status(400).json({ error: "Description is required" })
  }

  if (!duration || isNaN(duration)) {
    return res.status(400).json({ error: "Valid duration is required" })
  }

  duration = parseInt(duration)

  // Usar fecha actual si no se proporciona
  const exerciseDate = date ? new Date(date) : new Date()

  // Validar fecha
  if (isNaN(exerciseDate.getTime())) {
    return res.status(400).json({ error: "Invalid date" })
  }

  // Crear ejercicio
  const newExercise = {
    description,
    duration,
    date: exerciseDate.toDateString(),
    _id: generateId(),
    userId: _id,
  }

  exercises.push(newExercise)

  // 8. Respuesta con estructura de Ejercicio
  res.json({
    _id: user._id,
    username: user.username,
    date: newExercise.date,
    duration: newExercise.duration,
    description: newExercise.description,
  })
})

// 9. GET /api/users/:_id/logs - Obtener registro de ejercicios
app.get("/api/users/:_id/logs", (req, res) => {
  const { _id } = req.params
  const { from, to, limit } = req.query

  // Buscar usuario
  const user = users.find((u) => u._id === _id)
  if (!user) {
    return res.status(404).json({ error: "User not found" })
  }

  // Filtrar ejercicios del usuario
  let userExercises = exercises.filter((ex) => ex.userId === _id)

  // Aplicar filtro de fecha 'from'
  if (from) {
    const fromDate = new Date(from)
    if (!isNaN(fromDate.getTime())) {
      userExercises = userExercises.filter((ex) => {
        const exDate = new Date(ex.date)
        return exDate >= fromDate
      })
    }
  }

  // Aplicar filtro de fecha 'to'
  if (to) {
    const toDate = new Date(to)
    if (!isNaN(toDate.getTime())) {
      toDate.setHours(23, 59, 59, 999)
      userExercises = userExercises.filter((ex) => {
        const exDate = new Date(ex.date)
        return exDate <= toDate
      })
    }
  }

  // Aplicar límite
  if (limit && !isNaN(limit)) {
    userExercises = userExercises.slice(0, parseInt(limit))
  }

  // Formatear ejercicios para la respuesta
  const log = userExercises.map((ex) => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date,
  }))

  // 11. Estructura de Registro - objeto de usuario con propiedad log agregada
  const response = {
    _id: user._id,
    username: user.username,
    count: userExercises.length, // count debe ser el número de ejercicios después de aplicar filtros
    log: log,
  }

  res.json(response)
})

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log("Your app is listening on port " + listener.address().port)
})
