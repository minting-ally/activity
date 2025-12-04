package com.example.controller;


import com.example.bean.Message;
import com.example.bean.ResultDTO;
import com.example.entity.User;
import com.example.mapper.MessageMapper;
import com.example.mapper.UserMapper;
import com.example.service.impl.MessageServiceImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/message")
public class MessageController {

    @Autowired
    private MessageServiceImpl messageService;

    @Autowired
    private MessageMapper messageMapper;

    @Autowired
    private UserMapper userMapper;

    /**
     * 获取聊天历史记录
     */
    @GetMapping("/history/{userId}/{targetUserId}")
    public ResultDTO getChatHistory(@PathVariable Integer userId, @PathVariable Integer targetUserId) {
        List<Message> messages = messageService.getChatHistory(userId, targetUserId);
        return ResultDTO.success(messages);
    }

    /**
     * 获取私聊会话列表
     */
    @GetMapping("/privateChats/{userId}")
    public ResultDTO getPrivateChats(@PathVariable Integer userId) {
        try {
            // 获取该用户的所有私聊消息
            List<Message> allMessages = messageMapper.selectList(null);
            
            // 过滤出与当前用户相关的消息
            List<Message> userMessages = allMessages.stream()
                .filter(msg -> msg.getFromUser().equals(userId) || msg.getToUser().equals(userId))
                .collect(Collectors.toList());
            
            // 按对方用户ID分组，获取最后一条消息
            Map<Integer, Message> lastMessages = new HashMap<>();
            for (Message msg : userMessages) {
                Integer otherUserId = msg.getFromUser().equals(userId) ? msg.getToUser() : msg.getFromUser();
                Message lastMsg = lastMessages.get(otherUserId);
                if (lastMsg == null || msg.getCreateTime().after(lastMsg.getCreateTime())) {
                    lastMessages.put(otherUserId, msg);
                }
            }
            
            // 构建会话列表
            List<Map<String, Object>> conversations = new ArrayList<>();
            for (Map.Entry<Integer, Message> entry : lastMessages.entrySet()) {
                Integer otherUserId = entry.getKey();
                Message lastMsg = entry.getValue();
                
                // 获取对方用户信息
                User otherUser = userMapper.selectById(otherUserId);
                
                Map<String, Object> conversation = new HashMap<>();
                conversation.put("userId", otherUserId);
                conversation.put("targetUserId", otherUserId);
                conversation.put("userName", otherUser != null ? (otherUser.getStudentName() != null ? otherUser.getStudentName() : "用户" + otherUserId) : "用户" + otherUserId);
                conversation.put("targetUserName", otherUser != null ? (otherUser.getStudentName() != null ? otherUser.getStudentName() : "用户" + otherUserId) : "用户" + otherUserId);
                conversation.put("avatar", otherUser != null ? otherUser.getAvatar() : "");
                conversation.put("targetAvatar", otherUser != null ? otherUser.getAvatar() : "");
                conversation.put("lastMessage", lastMsg.getContent());
                conversation.put("lastMessageTime", lastMsg.getCreateTime());
                conversation.put("lastTime", lastMsg.getCreateTime());
                conversation.put("unreadCount", 0); // TODO: 实现未读消息计数
                
                conversations.add(conversation);
            }
            
            // 按最后消息时间排序
            conversations.sort((a, b) -> {
                Date timeA = (Date) a.get("lastMessageTime");
                Date timeB = (Date) b.get("lastMessageTime");
                if (timeA == null && timeB == null) return 0;
                if (timeA == null) return 1;
                if (timeB == null) return -1;
                return timeB.compareTo(timeA); // 降序
            });
            
            return ResultDTO.success(conversations);
        } catch (Exception e) {
            e.printStackTrace();
            return ResultDTO.error("获取私聊会话列表失败: " + e.getMessage());
        }
    }

    /**
     * 获取可聊天的用户列表
     */
    @GetMapping("/availableUsers/{userId}")
    public ResultDTO getAvailableUsers(@PathVariable Integer userId, @RequestParam(required = false) String keyword) {
        try {
            List<User> allUsers = userMapper.selectList(null);
            
            // 过滤掉自己
            List<User> availableUsers = allUsers.stream()
                .filter(user -> !user.getId().equals(userId))
                .collect(Collectors.toList());
            
            // 如果有关键词，进行搜索
            if (keyword != null && !keyword.trim().isEmpty()) {
                String lowerKeyword = keyword.toLowerCase();
                availableUsers = availableUsers.stream()
                    .filter(user -> {
                        String name = user.getStudentName();
                        String studentNo = user.getStudentNo();
                        return (name != null && name.toLowerCase().contains(lowerKeyword)) ||
                               (studentNo != null && studentNo.toLowerCase().contains(lowerKeyword));
                    })
                    .collect(Collectors.toList());
            }
            
            return ResultDTO.success(availableUsers);
        } catch (Exception e) {
            e.printStackTrace();
            return ResultDTO.error("获取可用用户列表失败: " + e.getMessage());
        }
    }

    /**
     * 标记消息为已读
     */
    @PostMapping("/markAsRead/{userId}/{fromUserId}")
    public ResultDTO markMessagesAsRead(@PathVariable Integer userId, @PathVariable Integer fromUserId) {
        try {
            // TODO: 实现标记已读功能（如果数据库有已读字段）
            // 目前只是返回成功
            return ResultDTO.success("标记已读成功");
        } catch (Exception e) {
            e.printStackTrace();
            return ResultDTO.error("标记已读失败: " + e.getMessage());
        }
    }

    /**
     * 清空聊天记录
     */
    @DeleteMapping("/history/{userId}/{targetUserId}")
    public ResultDTO clearChatHistory(@PathVariable Integer userId, @PathVariable Integer targetUserId) {
        try {
            // 删除两个用户之间的所有消息
            List<Message> messages = messageService.getChatHistory(userId, targetUserId);
            for (Message msg : messages) {
                messageMapper.deleteById(msg.getId());
            }
            return ResultDTO.success("清空聊天记录成功");
        } catch (Exception e) {
            e.printStackTrace();
            return ResultDTO.error("清空聊天记录失败: " + e.getMessage());
        }
    }
}
