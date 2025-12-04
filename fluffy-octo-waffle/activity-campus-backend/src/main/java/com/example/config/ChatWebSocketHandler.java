package com.example.config;

import com.example.bean.Message;
import com.example.service.impl.MessageServiceImpl;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ChatWebSocketHandler extends TextWebSocketHandler {

    // 存储用户连接: userId -> WebSocketSession
    private static final Map<Integer, WebSocketSession> users = new ConcurrentHashMap<>();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    private MessageServiceImpl messageService;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Integer userId = getUserIdFromSession(session);
        users.put(userId, session);
        System.out.println("用户 " + userId + " 连接成功，当前在线: " + users.size());
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        Integer fromUserId = null;
        Integer toUserId = null;
        String content = null;
        try {
            fromUserId = getUserIdFromSession(session);
            JsonNode json = objectMapper.readTree(message.getPayload());

            toUserId = json.get("to").asInt();
            content = json.get("content").asText();

            // 保存消息到数据库
            Message msg = new Message();
            msg.setFromUser(fromUserId);
            msg.setToUser(toUserId);
            msg.setContent(content);
            msg.setCreateTime(new Date());
            messageService.saveMessage(msg);

            // 发送给接收者
            sendMessagePayload(toUserId, msg, "message", "sent", null);

            // 发送回执给发送者
            sendMessagePayload(fromUserId, msg, "ack", "sent", null);

        } catch (Exception e) {
            Integer userId = fromUserId != null ? fromUserId : getUserIdFromSession(session);
            sendMessagePayload(userId, null, "ack", "failed", e.getMessage(), toUserId, content);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) throws Exception {
        Integer userId = getUserIdFromSession(session);
        users.remove(userId);
        System.out.println("用户 " + userId + " 断开连接");
    }

    private void sendMessagePayload(Integer targetUserId, Message msg, String type, String status, String errorMessage) {
        sendMessagePayload(targetUserId, msg, type, status, errorMessage, null, null);
    }

    private void sendMessagePayload(Integer targetUserId, Message msg, String type, String status,
                                    String errorMessage, Integer toUserIdFallback, String contentFallback) {
        if (targetUserId == null) {
            return;
        }
        WebSocketSession session = users.get(targetUserId);
        if (session == null || !session.isOpen()) {
            return;
        }
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("type", type);
            payload.put("status", status);
            payload.put("time", new Date());

            if (msg != null) {
                payload.put("messageId", msg.getId());
                payload.put("from", msg.getFromUser());
                payload.put("to", msg.getToUser());
                payload.put("content", msg.getContent());
                payload.put("sentTime", msg.getCreateTime());
            } else {
                payload.put("to", toUserIdFallback);
                payload.put("content", contentFallback);
            }

            if (errorMessage != null) {
                payload.put("error", errorMessage);
            }

            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(payload)));
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private Integer getUserIdFromSession(WebSocketSession session) {
        try {
            String query = session.getUri().getQuery();
            if (query == null || query.isEmpty()) {
                throw new IllegalArgumentException("WebSocket连接缺少userId参数");
            }
            // 从 ?userId=123 中提取用户ID
            String[] params = query.split("=");
            if (params.length < 2) {
                throw new IllegalArgumentException("WebSocket连接参数格式错误: " + query);
            }
            return Integer.parseInt(params[1]);
        } catch (Exception e) {
            System.err.println("获取用户ID失败: " + e.getMessage());
            throw new IllegalArgumentException("无法从WebSocket会话中获取用户ID", e);
        }
    }
}
