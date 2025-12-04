package com.example.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.example.bean.Message;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface MessageMapper extends BaseMapper<Message> {

    // 查询两个用户之间的聊天记录
    @Select("SELECT * FROM t_message WHERE (from_user = #{user1} AND to_user = #{user2}) OR (from_user = #{user2} AND to_user = #{user1}) ORDER BY create_time")
    List<Message> selectChatHistory(@Param("user1") Integer user1, @Param("user2") Integer user2);
}
