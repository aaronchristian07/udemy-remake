import { useAuthStore } from "../stores/authStore"

const HomePage = () => {
    const user = useAuthStore.getState().user
    console.log("home page", user)

    return (
        <p>Home Page</p>
    )
}

export default HomePage