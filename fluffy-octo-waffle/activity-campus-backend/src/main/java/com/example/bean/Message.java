package com.example.bean;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.util.Date;

@Data
@TableName("t_message")
public class Message {

    @TableId(type = IdType.AUTO)
    private Integer id;

    @TableField("from_user")
    private Integer fromUser;

    @TableField("to_user")
    private Integer toUser;

    private String content;

    @TableField("create_time")
    private Date createTime;
}
