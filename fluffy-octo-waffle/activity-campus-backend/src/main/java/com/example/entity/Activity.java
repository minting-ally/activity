package com.example.entity;

import java.math.BigDecimal;

import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.IdType;
import java.util.Date;
import com.baomidou.mybatisplus.annotation.TableId;
import java.io.Serializable;
import java.util.List;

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
@TableName("t_activity")
public class Activity implements Serializable {

    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    /**
     * 活动名称
     */
    private String activityName;

    /**
     * 活动类型
     */
    private String activityType;

    /**
     * 描述
     */
    private String description;

    /**
     * 活动最大人数
     */
    private Integer activityMaxCount;

    /**
     * 经度
     */
    private BigDecimal longitude;

    /**
     * 纬度
     */
    private BigDecimal latitude;

    /**
     * 位置
     */
    private String location;

    /**
     * 创建人
     */
    private Integer createBy;

    /**
     * 创建时间
     */
    private Date createTime;

    /**
     * 报名开始时间
     */
    private Date applyStartTime;

    /**
     * 报名结束时间
     */
    private Date applyEndTime;

    /**
     * 加入团队是否审核(0-否 1-是）
     */
    private String auditStatus;

    /**
     * 举办时间
     */
    private Date holdTime;

    /**
     * 打卡距离(km)
     */
    private Double checkInDistance;

    /**
     * 签到开始时间
     */
    private Date checkInStartTime;

    /**
     * 签到结束时间
     */
    private Date checkInEndTime;

    @TableField(exist = false)
    private String createName;

    /**
     * 活动人数
     */
    @TableField(exist = false)
    private Integer activityCount;

    /**
     * 加入活动的状态
     * （0-未加入 1-待审核 2-已加入 3-被拒绝 4-人数已满）
     */
    @TableField(exist = false)
    private String activityJoinStatus;

    /**
     * 待审核数量
     */
    @TableField(exist = false)
    private Integer pendingCount;


    /**
     * 申请时间
     */
    @TableField(exist = false)
    private Date applyTime;

    /**
     * 活动成员
     */
    @TableField(exist = false)
    private List<User> activityMembers;

    /**
     * 待审核成员
     */
    @TableField(exist = false)
    private List<User> pendingMembers;


}
