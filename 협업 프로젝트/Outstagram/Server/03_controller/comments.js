import *  as commentService from "../04_service/comments.js"
import {ApiError} from "../102_utils/api/ApiError.js"
import * as userRepository from "../05_data/users.js"
import logger from "../102_utils/log.js"
// throw new ApiError(400,"")
export async function getCommentsByPostId(req, res) {
    const postId=req.params.postId
    const loginUserId = req.id
    const data= await commentService.getAll(postId,loginUserId)
    res.status(200).json({
        success:true,
        data
    })
}

export async function createComment(req, res) {
  try {
    const postId=req.params.postId
    const user_id = req.id
    const {content}=req.body

    
    const user = await userRepository.findById(user_id)
    logger("/03_controller/comments.js createComment",
      `user: ${user.userid} content: ${content}`
    )
    const data=await commentService.createCommetBypostId({postId,user_id,userid: user.userid,content})
    res.status(201).json({
        success:true,
        data
    })
  }
  catch (error) {
    logger("/03_controller/comments.js createComment",
      `error: ${error.message}`
    )
    throw error
  }
}
export async function deleteComment(req,res) {
    const commentId= req.params.commentId
    const user_Id = req.id
    await commentService.deleteByComment(commentId, user_Id);
    res.status(204).send("204 No Content")
}

// 댓글 업데이트 기능은 존재하지 않음
// export async function updateComment(req, res) {
// }
