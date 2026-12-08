export default function handleLogout({ navigate }) {
  localStorage.setItem("token", "")
  localStorage.setItem("userid", "")

  navigate("/")
}