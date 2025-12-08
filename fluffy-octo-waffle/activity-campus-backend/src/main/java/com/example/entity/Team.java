package com.example.entity;

import java.math.BigDecimal;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.util.Date;
import java.io.Serializable;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonFormat;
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
@TableName("t_team")
public class Team implements Serializable {

    private static final long serialVersionUID = 1L;

    @TableId(value = "id", type = IdType.AUTO)
    private Integer id;

    /**
     * 团队名称
     */
    private String teamName;

    /**
     * 团队最大人数
     */
    private Integer teamMaxCount;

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
     * 描述
     */
    private String description;

    /**
     * 创建人
     */
    private Integer createBy;

    /**
     * 创建时间
     */
    private Date createTime;

    /**
     * 团队标签
     */
    private String teamTags;

    /**
     * 报名开始时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "GMT+8")
    private Date applyStartTime;

    /**
     * 报名结束时间
     */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss", timezone = "GMT+8")
    private Date applyEndTime;

    /**
     * 加入团队是否审核(0-否 1-是）
     */
    private String auditStatus;

    @TableField(exist = false)
    private String createName;

    /**
     * 团队人数
     */
    @TableField(exist = false)
    private Integer teamCount;

    /**
     * 加入团队的状态
     * （0-未加入 1-待审核 2-已加入 3-被拒绝 4-人数已满）
     */
    @TableField(exist = false)
    private String teamJoinStatus;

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
     * 团队成员
     */
    @TableField(exist = false)
    private List<User> teamMembers;

    /**
     * 待审核成员
     */
    @TableField(exist = false)
    private List<User> pendingMembers;




}
