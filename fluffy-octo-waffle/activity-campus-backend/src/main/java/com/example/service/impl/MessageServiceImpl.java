package com.example.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.bean.Message;
import com.example.mapper.MessageMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MessageServiceImpl {

    @Autowired
    private MessageMapper messageMapper;

    public boolean saveMessage(Message message) {
        return messageMapper.insert(message) > 0;
    }

    public List<Message> getChatHistory(Integer user1, Integer user2) {
        List<Message> messages = messageMapper.selectList(new LambdaQueryWrapper<Message>()
                .and(wrapper -> wrapper.eq(Message::getFromUser, user1)
                        .eq(Message::getToUser, user2))
                .or(wrapper -> wrapper.eq(Message::getFromUser, user2)
                        .eq(Message::getToUser, user1))
                .orderByAsc(Message::getCreateTime)
        );
        return messages;
    }
}
