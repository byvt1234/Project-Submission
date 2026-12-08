import express from "express"
import * as bookmarkController from "../03_controller/bookmarks.js"
import { isAuth } from "../02_middleware/auth.js"

const router = express.Router()

// 북마크 조회는 GET /api/users/me/bookmarks

// 북마크 생성은 POST /api/posts/:postId/bookmarks

// 북마크 삭제는 DELETE /api/posts/:postId/bookmarks

export default router
