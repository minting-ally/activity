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
 * @since 2025-11-27
 */
@Data
@EqualsAndHashCode(callSuper = false)
@TableName("t_activity_user")
public class ActivityUser implements Serializable {

    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    /**
     * 活动id
     */
    private Integer activityId;

    @TableField(exist = false)
    private String activityName;

    /**
     * 用户id
     */
    private Integer userId;

    @TableField(exist = false)
    private String userName;

    /**
     * 创建时间
     */
    private Date createTime;

    /**
     * 审核状态（0-未审核 1-审核通过 2-审核不通过）
     */
    private String auditState;

    /**
     * 审核时间
     */
    private Date auditTime;

    /**
     * 申请理由
     */
    private String applyReason;

    /**
     * 签到状态（0-未签到 1-已经签到）
     */
    private String checkInStatus;

    /**
     * 签到时间
     */
    private Date checkInTime;

    @TableField(exist = false)
    private Activity activity;

    /**
     * 前端传递的签到坐标（不入库）
     */
    @TableField(exist = false)
    private Double longitude;

    @TableField(exist = false)
    private Double latitude;


}
