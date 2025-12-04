package com.example.entity;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.IdType;
import java.util.Date;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * <p>
 * 
 * </p>
 *
 * @author 
 * @since 2025-11-24
 */
@Data
@EqualsAndHashCode(callSuper = false)
@TableName("t_team_user")
public class TeamUser implements Serializable {

    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    /**
     * 团队id
     */
    private Integer teamId;

    @TableField(exist = false)
    private String teamName;

    /**
     * 用户id
     */
    private Integer userId;

    @TableField(exist = false)
    private String userName;

    /**
     * 审核状态（0-未审核 1-审核通过 2-审核不通过）
     */
    private String auditState;

    /**
     * 审核时间
     */
    private Date auditTime;

    /**
     * 加入时间
     */
    private Date createTime;


    /**
     * 申请理由
     */
    private String applyReason;


}
