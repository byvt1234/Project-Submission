const config = {
  host: {
    address: import.meta.env.VITE_HOST_ADDRESS,
    port: import.meta.env.VITE_HOST_PORT,

    origin: `http://${import.meta.env.VITE_HOST_ADDRESS}:${import.meta.env.VITE_HOST_PORT}`
  },
  api: {
    baseUrl: `http://${import.meta.env.VITE_HOST_ADDRESS}:${import.meta.env.VITE_HOST_PORT}/api`
  },
  settings: {
    useDefaultUserImage: true,
    userDefaultImageSrc: "https://media.istockphoto.com/id/1934800957/ko/%EB%B2%A1%ED%84%B0/%EB%82%A8%EC%9E%90-%EB%B9%88-%EC%95%84%EB%B0%94%ED%83%80-%EC%86%8C%EC%85%9C-%EB%84%A4%ED%8A%B8%EC%9B%8C%ED%81%AC-%EC%9D%B4%EB%A0%A5%EC%84%9C-%ED%8F%AC%EB%9F%BC-%EB%B0%8F-%EB%8D%B0%EC%9D%B4%ED%8A%B8-%EC%82%AC%EC%9D%B4%ED%8A%B8%EC%97%90-%EB%8C%80-%ED%95%9C-%EB%B2%A1%ED%84%B0-%EC%82%AC%EC%A7%84-%EC%9E%90%EB%A6%AC-%ED%91%9C%EC%8B%9C%EC%9E%90-%EC%B1%84%EC%9B%8C%EC%A7%80%EC%A7%80-%EC%95%8A%EC%9D%80-%EC%82%AC%EC%9A%A9%EC%9E%90-%ED%94%84%EB%A1%9C%ED%95%84%EC%97%90-%EB%8C%80%ED%95%9C-%EB%82%A8%EC%84%B1-%EB%B0%8F-%EC%97%AC%EC%84%B1-%EC%82%AC%EC%A7%84-%EC%97%86%EC%9D%8C-%EC%9D%B4.jpg?s=612x612&w=0&k=20&c=dVIc8atlvaHwOwkm_CW7qkH_KEiYPwLUkNDQS5ECGmQ=",
  }
}

export default config